import * as T from 'three';
import {COAT, RIG, back, bump, flank, radii, type Profile, type Rig, type V} from './exoMorph';
import {Sculptor, lean, mixed, stout, type Frame} from './exoBeasts';
import {gene, type Titan} from './exoLineages';

/** The colossi. Each plan is sculpted at the scale of a beast, then drawn four to nineteen times larger:
 * rules read the same joints, soles and nerve knots as the sculptor. Feet at 0, facing -z. */
export type Limb = {side: number; at: V; sole: V; r: number; phase: number; power: number};
export type TitanBuild = {
  /** Height of the trunk, how far it sinks when it kneels, ground radius and full height. */
  hip: number; kneel: number; radius: number; tall: number;
  limbs: Limb[];
  /** Nerve knots, on the outside of a limb or a ring of the body. `limb` moves with its leg. */
  nodes: {at: V; r: number; limb: number}[];
};
const g = (l: Titan, key: string, lo = 0, hi = 1) => lo + (hi - lo) * gene(l, key);
const REACH = 2.1;

function frameOf(l: Titan): Frame {
  const k = (key: string, a = .84, b = 1.2) => g(l, 'f/' + key, a, b), long = k('long'), wide = k('wide'), hip = k('hip', .84, 1.18), neck = k('neck', .8, 1.24);
  const f = ({
    longcou: {L: 2, W: .92, H: .96, hip: 3, rows: stout, arch: .12, neck: {length: 2.7, rise: 2.5, width: .4}, skull: .36, tail: 2.5},
    montagne: {L: 2.1, W: 1.4, H: .62, hip: 1.62, rows: stout, arch: 0, neck: {length: .7, rise: -.1, width: .5}, skull: .52, tail: 1},
    poing: {L: 1.35, W: .98, H: 1.02, hip: 2.5, rows: lean, arch: .1, neck: {length: .3, rise: .5, width: .46}, skull: .5, tail: .5},
    defenses: {L: 1.6, W: .92, H: 1.12, hip: 2.6, rows: stout, arch: .16, neck: {length: .45, rise: .5, width: .56}, skull: .62, tail: .7},
    belier: {L: 1.9, W: 1.08, H: .96, hip: 1.95, rows: stout, arch: .08, neck: {length: .5, rise: -.12, width: .62}, skull: .66, tail: 1},
    ossuaire: {L: 1.9, W: .5, H: .3, hip: 3, rows: lean, arch: .16, neck: {length: 1.1, rise: .7, width: .26}, skull: .5, tail: 2.6},
  } as Record<string, Frame>)[l.plan];
  if (!f) return {L: 1, W: .8, H: .6, hip: 1, rows: stout, arch: 0, neck: {length: .3, rise: 0, width: .3}, skull: .36, tail: 0};
  return {...f, L: f.L * long, W: f.W * wide, H: f.H * (.5 + .5 * wide), hip: f.hip * hip, neck: {length: f.neck.length * neck, rise: f.neck.rise * neck, width: f.neck.width * (.6 + .4 * wide)}};
}

const known = new Map<string, TitanBuild>();
export function titanBuild(l: Titan): TitanBuild {
  const old = known.get(l.id);
  if (old) return old;
  const f = frameOf(l), {L, W, hip, H} = f, limbs: Limb[] = [], thick = g(l, 'limb', .86, 1.18), knee = REACH / l.size;
  const pair = (z: number, x: number, r: number, phase: number, out = .06, reach = 0, y = hip - .05, power = .24) => {
    for (const side of [-1, 1]) limbs.push({side, at: [side * x, y, z], sole: [side * (x + out), .07 + r * .2, z + reach], r: r * thick, phase: phase + (side > 0 ? Math.PI : 0), power});
  };
  let build: Omit<TitanBuild, 'limbs' | 'nodes'>;
  switch (l.plan) {
    case 'longcou': pair(-.6 * L, W * .72, .4, 0); pair(.6 * L, W * .72, .43, Math.PI); build = {hip, kneel: hip * .56, radius: L * 1.1, tall: hip + H + f.neck.rise + .6}; break;
    case 'montagne': for (const i of [-1, 0, 1]) pair(i * .62 * L, W * .8, .4, i * Math.PI, .14); build = {hip, kneel: hip * .52, radius: L * 1.1, tall: hip + 2.4}; break;
    case 'poing': pair(-.72 * L, W * 1.12, .4, 0, .3, -.35, hip + H * .55); pair(.62 * L, W * .62, .42, Math.PI, .12, -.1); build = {hip, kneel: hip * .5, radius: L * 1.2, tall: hip + H + 1.1}; break;
    case 'defenses': pair(-.6 * L, W * .7, .42, 0); pair(.62 * L, W * .7, .42, Math.PI); build = {hip, kneel: hip * .54, radius: L * 1.15, tall: hip + H * 1.5}; break;
    case 'belier': pair(-.58 * L, W * .74, .42, 0, .1); pair(.6 * L, W * .74, .44, Math.PI, .1); build = {hip, kneel: hip * .5, radius: L * 1.1, tall: hip + H * 1.4}; break;
    case 'ossuaire': pair(-.7 * L, W * .95, .27, 0, .22); pair(.66 * L, W * .95, .29, Math.PI, .22); build = {hip, kneel: hip * .56, radius: L, tall: hip + 1.4}; break;
    case 'brumes': {
      const h = g(l, 'stilt', 6, 7.6), n = l.head % 2 ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = (i + .5) / n * 2 * Math.PI, side = Math.sin(a) > 0 ? 1 : -1, far = g(l, 'span', 2.1, 2.8);
        limbs.push({side, at: [Math.sin(a) * .8, h, -Math.cos(a) * .9], sole: [Math.sin(a) * far, .06, -Math.cos(a) * far], r: .17 * thick, phase: i * Math.PI + (n > 4 ? 0 : i * .4), power: .13});
      }
      build = {hip: h, kneel: h * .62, radius: far(l) + .2, tall: h + 1.5}; break;
    }
    case 'bastion': {
      const h = g(l, 'stand', 1.5, 2);
      for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
        const z = -.35 + .62 * i;
        limbs.push({side, at: [side * 1.35, h, z], sole: [side * (2.75 + .1 * (i % 2)), .05, z * 1.9 + .1], r: .24 * thick, phase: i * Math.PI + (side > 0 ? Math.PI : 0), power: .2});
      }
      build = {hip: h, kneel: h * .56, radius: 2.7, tall: h + 1.9}; break;
    }
    case 'recif': {
      const n = 5 + l.head;
      for (let i = 0; i < n; i++) {
        const a = (i + .5) / n * 2 * Math.PI, side = Math.sin(a) > 0 ? 1 : -1;
        limbs.push({side, at: [Math.sin(a) * .62, 1.55, -Math.cos(a) * .62], sole: [Math.sin(a) * 1.75, .1, -Math.cos(a) * 1.75], r: .27 * thick, phase: i * 2.4, power: .2});
      }
      build = {hip: 1.7, kneel: .9, radius: 1.8, tall: 6.2}; break;
    }
    case 'serpent': build = {hip: 1.2, kneel: 1.5, radius: 2.4, tall: 4.4}; break;
    case 'abime': build = {hip: 1.2, kneel: 2.6, radius: 1.5, tall: 6.4}; break;
    default: build = {hip: 0, kneel: 0, radius: 1, tall: 1};
  }
  const nodes: TitanBuild['nodes'] = [], knot = .62 / l.size;
  if (limbs.length) {
    // Four at most, spread over the limbs, at the height of a raised arm.
    const step = limbs.length > 4 ? limbs.length / 4 : 1;
    for (let i = 0; i < Math.min(4, limbs.length); i++) {
      const limb = Math.floor(i * step), m = limbs[limb], t = 1 - knee / m.at[1], bow = l.plan === 'bastion' || l.plan === 'recif' || l.plan === 'brumes';
      const q = bow ? along(l, m, knee) : [m.at[0] + (m.sole[0] - m.at[0]) * t, knee, m.at[2] + (m.sole[2] - m.at[2]) * t] as V;
      const flat = bow ? Math.hypot(q[0], q[2]) || 1 : 1, r = m.r * (bow ? .62 : .82);
      nodes.push({at: bow ? [q[0] + q[0] / flat * r, q[1], q[2] + q[2] / flat * r] : [q[0] + m.side * r, q[1], q[2]], r: knot, limb});
    }
  } else if (l.plan === 'serpent') for (const [side, z, x] of [[1, -.9, .5], [-1, 1.1, .5], [1, 3, .44]]) nodes.push({at: [side * x, knee, z], r: knot, limb: -1});
  else if (l.plan === 'abime') for (const i of [0, 1, 2]) nodes.push({at: [Math.sin(i * 2.09 + .5) * .92, knee, -Math.cos(i * 2.09 + .5) * .92], r: knot, limb: -1});
  const made = {...build, limbs, nodes};
  if (known.size > 400) known.clear();
  known.set(l.id, made);
  return made;
}
const far = (l: Titan) => g(l, 'span', 2.1, 2.8);
/** Line of a limb that arches out of the body before it comes down. */
function arc(l: Titan, {at, sole}: Limb): V[] {
  const lift = l.plan === 'brumes' ? .16 : l.plan === 'bastion' ? .5 : .05, wide = l.plan === 'brumes' ? .52 : .6;
  const mid = (t: number, y: number): V => [at[0] + (sole[0] - at[0]) * t, y, at[2] + (sole[2] - at[2]) * t];
  return l.plan === 'recif' ? [at, mid(.55, at[1] * .92), mid(.92, at[1] * .42), sole] : [at, mid(wide, at[1] * (1 + lift)), mid(.88, at[1] * .52), sole];
}
/** Point of that line at a height above the ground, on its way down. */
function along(l: Titan, m: Limb, y: number): V {
  const line = new T.CatmullRomCurve3(arc(l, m).map(p => new T.Vector3(...p)), false, 'centripetal'), v = new T.Vector3();
  for (let i = 60; i >= 0; i--) { line.getPoint(i / 60, v); if (v.y >= y) break; }
  return [v.x, y, v.z];
}

const rock = new T.Color('#6f675c');
/** Line of a limb from its sole to the trunk: what a climber follows. */
export const limbLine = (l: Titan, m: Limb): V[] => {
  const bow = l.plan === 'bastion' || l.plan === 'recif' || l.plan === 'brumes', line = new T.CatmullRomCurve3((bow ? arc(l, m) : [m.at, m.sole]).map(p => new T.Vector3(...p)), false, 'centripetal');
  return Array.from({length: 25}, (_, i) => { const p = bow ? line.getPoint(1 - i / 24) : new T.Vector3(...m.sole).lerp(new T.Vector3(...m.at), i / 24); return [p.x, p.y, p.z]; });
};

class Builder extends Sculptor {
  /** `bare`: the hide alone, without its woods, its crystals or its knots. */
  constructor(readonly l: Titan, detail: number, readonly bare = false) { super(l, detail); }
  knots(b: TitanBuild) {
    if (this.bare) return;
    for (const {at, r, limb} of b.nodes) {
      const m = b.limbs[limb], rig: Rig | undefined = m && {kind: RIG.leg, at: m.at, phase: m.phase, power: m.power, weight: () => .8};
      const live = new T.Color(this.l.hues[2]).lerp(new T.Color('#ffb060'), .35);
      this.m.ball(at, [r, r * 1.25, r], {sides: 9, steps: 7, paint: live, coat: COAT.flesh, glow: .8, rig, shape: d => 1 + .1 * Math.cos(d.y * 7)});
      // The skin parts around the knot.
      for (let i = 0; i < 6; i++) { const a = i * 1.047; this.m.ball([at[0] * .985, at[1] + Math.cos(a) * r * 1.4, at[2] + Math.sin(a) * r * 1.15], [r * .5, r * .55, r * .5], {sides: 6, steps: 4, paint: this.bone, coat: COAT.shell, rig}); }
    }
  }
  /** A pillar with folds at its knee and nails at its sole. */
  pillar({side, at, sole, r, phase, power}: Limb, style: 'column' | 'arm' | 'bone' = 'column') {
    const {m, skin, bone} = this, h = at[1], rig: Rig = {kind: RIG.leg, at, phase, power}, foot: Rig = {...rig, weight: () => 1}, dx = sole[0] - at[0], dz = sole[2] - at[2], arm = style === 'arm';
    const w = (t: number, y: number, z: number, x = 0): V => [at[0] + dx * t + side * x, h * y, at[2] + dz * t + z * h];
    // The limb begins inside the trunk, as a shoulder: no edge shows where they meet.
    const path: V[] = [[at[0] - side * r * .75, h + r * .75, at[2]], [at[0] - side * r * .12, h + r * .1, at[2]], w(.4, .62, arm ? .04 : -.05, arm ? .2 * r : 0), w(.75, .34, arm ? -.03 : .045), w(1, .1, .01), sole];
    const rows: Profile = style === 'bone' ? [[0, r * .1], [.08, r * 1.2, r * 1.5], [.24, r * 1.5, r * 1.8], [.46, r * .62], [.55, r * 1.05], [.7, r * .56], [.92, r * .7], [1, r * .9]]
      : arm ? [[0, r * .12], [.09, r * .98, r * 1.1], [.25, r * 1.32], [.47, r * .82], [.62, r * 1.05], [.85, r * .86], [1, r * 1.12]] : [[0, r * .12], [.09, r, r * 1.2], [.26, r * 1.24, r * 1.4], [.53, r * .84], [.6, r * .92], [.82, r * .8], [1, r * 1.04]];
    m.tube(path, rows, {sides: 16, steps: 26, up: [0, 0, -1], paint: skin, shape: (t, a) => 1 + .035 * Math.sin(t * 70) * bump(t, .55, .16) + .03 * Math.cos(a * 5 + t * 6), hollow: (t, a) => .82 - .2 * t + .1 * Math.cos(a * 5 + t * 6), rig});
    m.ball([sole[0], r * .3, sole[2] - r * .16], [r * 1.16, r * .42, r * 1.3], {sides: 14, steps: 7, paint: skin, hollow: () => .64, rig: foot});
    const nails = arm ? 4 : 5;
    for (let i = 0; i < nails; i++) { const a = (i / (nails - 1) - .5) * 2.1; m.ball([sole[0] + Math.sin(a) * r * 1.08, r * .2, sole[2] - r * .16 - Math.cos(a) * r * 1.2], [r * .24, r * .25, r * .22], {sides: 7, steps: 5, paint: bone, coat: COAT.horn, rig: foot}); }
    if (style === 'bone') m.spike(w(.42, .62, .03), w(.42, .8, .2), r * .55, {paint: bone, rig: {...rig, weight: () => .4}});
  }
  /** A jointed limb that arches over its own knee. */
  arch(limb: Limb, soft = false) {
    const {m, skin, bone} = this, {at, sole, r, phase, power} = limb, rig: Rig = {kind: RIG.leg, at, phase, power}, path = arc(this.l, limb);
    m.tube(path, soft ? [[0, r * 1.7], [.3, r * 1.2], [.7, r * .7], [1, r * .26]] : [[0, r], [.12, r * 1.3], [.36, r * .72], [.42, r * 1.16], [.5, r * .8], [.72, r * .56], [.77, r * .8], [.84, r * .5], [1, r * .2]],
      {sides: 11, steps: 30, up: [0, 0, -1], paint: soft ? (t: number) => skin.clone().lerp(this.crest, .5 * t) : skin, coat: soft ? COAT.flesh : COAT.skin, shape: soft ? (t, a) => 1 + .1 * Math.max(0, Math.cos(a * 2)) * Math.sin(t * 60) : undefined, hollow: (t, a) => .86 - .2 * t - .14 * (1 - back(a)), rig});
    if (soft) { for (let i = 0; i < 7; i++) m.ball([sole[0] * (.62 + .05 * i), .32 * (1 - i / 7) + .1, sole[2] * (.62 + .05 * i)], [.07, .05, .07], {sides: 6, steps: 4, paint: this.crest, coat: COAT.flesh, glow: .3, rig: {...rig, weight: () => .9}}); return; }
    const knee = path[1]; m.spike([knee[0], knee[1] - .02, knee[2]], [knee[0] * 1.12, knee[1] + r * 3, knee[2] * 1.12], r * .6, {paint: bone, rig: {...rig, weight: () => .4}});
    const out = Math.atan2(sole[0], -sole[2]);
    for (const e of [-1, 0, 1]) m.spike([sole[0], r * .8, sole[2]], [sole[0] + Math.sin(out + e) * r * 2.4, .01, sole[2] - Math.cos(out + e) * r * 2.4], r * .42, {paint: bone, bend: [0, r * .5, 0], rig: {...rig, weight: () => 1}});
  }

  /** What grew on it for centuries. Points are places on the back with their outward direction. */
  crown(spots: {p: V; n: V; k: number}[]) {
    if (this.bare) return;
    const {m, l, bone, crest, skin} = this, leaf = new T.Color(l.hues[1]).lerp(new T.Color('#4d6a34'), .55), bark = mixed('#4b3b2c', l.hues[0], .3), glow = new T.Color(l.hues[2]);
    spots.forEach(({p, n, k}, i) => {
      const r = (s: number) => (i * .618 + s * .377) % 1, up = (d: number, x = 0, z = 0): V => [p[0] + n[0] * d + x, p[1] + n[1] * d, p[2] + n[2] * d + z];
      switch (l.ornament) {
        case 0: {
          // A wood of its own: trunk, two or three crowns, each lit as one volume.
          const h = (.42 + .5 * r(1)) * k, lean = (r(2) - .5) * .2; m.tube([up(-.08), up(h * .5, lean), [p[0] + lean, p[1] + h, p[2]]], [[0, .05 * k], [.5, .032 * k], [1, .016 * k]], {sides: 6, steps: 5, paint: bark, coat: COAT.bark});
          for (let j = 0; j < 3; j++) { const a = j * 2.1 + i, q: V = [p[0] + lean + Math.sin(a) * .15 * k, p[1] + h * (.86 + .16 * j), p[2] + Math.cos(a) * .15 * k], s = (.23 - .035 * j) * k * (1 + .4 * r(3));
            m.ball(q, [s, s * .72, s], {sides: 9, steps: 6, paint: leaf, coat: COAT.foliage, soft: .7, shape: d => 1 + .16 * Math.sin(d.x * 9 + i) * Math.cos(d.z * 8 + j), hollow: t => 1 - .55 * t, rig: {kind: RIG.sway, phase: i, power: .06, weight: () => 1}}); }
          break;
        }
        case 1: m.tube([up(-.12), up(.35 * k, .04), up((.7 + .7 * r(1)) * k, .1 * (r(2) - .5), .16)], [[0, .17 * k, .13 * k], [.4, .12 * k, .09 * k], [.8, .06 * k], [1, .008]], {sides: 7, steps: 7, paint: (t: number) => rock.clone().lerp(bone, .3 + .5 * t), coat: COAT.horn, shape: (t, a) => 1 + .16 * Math.cos(a * 3 + t * 5)}); break;
        case 2: for (let j = 0; j < 4; j++) { const a = j * 1.57 + i, d: V = [n[0] + Math.sin(a) * .7, n[1], n[2] + Math.cos(a) * .7]; m.leaf(up(-.05), d, [Math.cos(a), .2, -Math.sin(a)], (.5 + .4 * r(j)) * k, .17 * k, {paint: (t: number) => crest.clone().lerp(glow, .7 * t), coat: COAT.crest, both: true, rows: 5, fall: -.5, wave: .3, ao: .5, wide: t => .25 + 1.1 * t - .5 * t * t}); } break;
        case 3: { const h = (.25 + .42 * r(1)) * k, w = (.24 + .2 * r(2)) * k; m.tube([up(-.08), up(h)], [[0, .07 * k], [.6, .05 * k], [1, .07 * k]], {sides: 8, steps: 4, paint: bone, coat: COAT.flesh});
          m.ball(up(h), [w, w * .5, w], {sides: 13, steps: 8, paint: (t: number) => t < .56 ? mixed(l.hues[1], l.hues[2], .35) : bone, coat: COAT.flesh, glow: t => t > .56 ? .35 : .04, shape: d => d.y < 0 ? .94 : 1, hollow: t => t > .56 ? .5 : 1 - .3 * t}); break; }
        case 4: for (let j = 0; j < 3; j++) { const a = j * 2.1 + i, s = (.5 + .6 * r(j)) * k * (j ? .6 : 1); m.tube([up(-.08), up(s, Math.sin(a) * .22 * k * (j ? 1 : .2), Math.cos(a) * .22 * k * (j ? 1 : .2))], [[0, .085 * k], [.76, .1 * k], [1, .008]], {sides: 6, steps: 3, paint: (t: number) => mixed(l.hues[1], l.hues[2], .3 + .6 * t), coat: COAT.flesh, glow: t => .1 + .5 * t}); } break;
        case 5: for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, side = p[0] >= 0 ? 1 : -1; m.leaf([p[0] * 1.02 + Math.sin(a) * .1, p[1] + .02, p[2] + Math.cos(a) * .2], [side * .7, .1, Math.cos(a) * .3], [0, 1, 0], (.6 + .5 * r(j)) * k, .07 * k, {paint: (t: number) => leaf.clone().lerp(skin, .3 * t), coat: COAT.foliage, both: true, rows: 5, fall: 2.2, ao: .5, rig: {kind: RIG.sway, phase: j + i, power: .14}}); }
          m.ball(up(-.03), [.2 * k, .08 * k, .22 * k], {sides: 8, steps: 5, paint: leaf, coat: COAT.foliage}); break;
        case 6: { const h = (.24 + .3 * r(1)) * k; m.turned(up(0), [[.24 * k, -.1], [.17 * k, h * .5], [.12 * k, h], [.085 * k, h * .98], [.06 * k, h * .55]], {sides: 12, paint: (t: number) => t > .7 ? glow : mixed('#55493f', l.hues[0], .4 + .3 * t), coat: COAT.shell, glow: t => t > .7 ? 1.1 : 0, shape: (t, a) => 1 + .07 * Math.cos(a * 4 + i)}); break; }
        default: m.ball(up(-.06), [.18 * k * (1 + r(1)), .1 * k, .22 * k * (1 + r(2))], {sides: 8, steps: 5, paint: i % 3 ? skin : bone, coat: i % 3 ? COAT.skin : COAT.shell});
      }
    });
  }
  /** Spread over an egg: golden angle, nothing on the flanks below the shoulder. */
  dome(centre: V, [w, h, d]: V, count: number, wide = 1.1, k = 1) {
    return Array.from({length: count}, (_, i) => {
      const u = Math.sqrt((i + .5) / count) * wide, a = i * 2.39996, n: V = [Math.sin(a) * Math.sin(u), Math.cos(u), Math.cos(a) * Math.sin(u)];
      return {p: [centre[0] + n[0] * w, centre[1] + n[1] * h, centre[2] + n[2] * d] as V, n, k: k * (1.15 - .4 * u) * (.75 + .5 * ((i * .618) % 1))};
    });
  }
  spine(f: Frame, count: number, wide: number, k = 1) {
    const read = radii(f.rows), {L, W, H, hip} = f;
    return Array.from({length: count}, (_, i) => {
      const z = ((i + .5) / count - .5) * 1.5 * L, a = ((i * .618) % 1 - .5) * wide, [rw, rh] = read((1 - z / L) / 2);
      return {p: [Math.sin(a) * W * rw, hip + f.arch * L * (1 - (z / L) ** 2) + Math.cos(a) * H * rh, z] as V, n: [Math.sin(a) * .7, .9, 0] as V, k: k * (.7 + .55 * ((i * .377) % 1))};
    });
  }
  folds(f: Frame) {
    // Hanging skin under the belly and the throat.
    const {m, skin} = this; for (let i = 0; i < 7; i++) { const z = (i / 6 - .5) * 1.1 * f.L; m.ball([0, f.hip - f.H * .72, z], [f.W * .5, f.H * .26, f.L * .14], {sides: 12, steps: 6, paint: skin, hollow: () => .42}); }
  }
}

function quadruped(s: Builder, f: Frame, b: TitanBuild) {
  const {l, m, bone, skin} = s;
  s.trunk(f); s.folds(f); s.tail(f);
  b.limbs.forEach((x, i) => s.pillar(x, l.plan === 'poing' && i < 2 ? 'arm' : 'column'));
  if (l.plan === 'montagne') {
    const rise = s.g('dome', 1.1, 1.75), c: V = [0, f.hip + .12, .08], size: V = [f.W * 1.26, rise, f.L * 1.12], rings = 3 + Math.round(s.g('rings', 0, 3));
    // Rock in strata: terraces, gullies, a skirt that overhangs the legs.
    m.ball(c, size, {sides: 40, steps: 24, coat: COAT.shell, paint: (t: number, a) => rock.clone().lerp(skin, .3 + .25 * Math.sin(t * rings * 9) + .1 * Math.cos(a * 5)),
      shape: d => (d.y < -.1 ? .62 + .38 * Math.max(0, 1 + (d.y + .1) * 1.6) : 1) + .045 * Math.sin(d.y * rings * 8) + .06 * Math.cos(Math.atan2(d.x, d.z) * 7 + d.y * 3) * (1 - Math.abs(d.y)) + .05 * Math.sin(d.x * 9) * Math.cos(d.z * 8), hollow: (t, a) => t > .54 ? .3 : 1 - .25 * t - .12 * (1 - back(a * 7))});
    s.crown(s.dome(c, [size[0], rise * 1.02, size[2]], 26, 1.15, 1.15));
  } else if (l.plan === 'defenses') s.crown([...s.spine(f, 11, 1.2, .8)]);
  else if (l.plan === 'belier') {
    for (let i = 0; i < 6; i++) { const z = (i / 5 - .5) * 1.6 * f.L, [rw, rh] = radii(f.rows)((1 - z / f.L) / 2); m.tube([[-f.W * rw * 1.02, f.hip - .1, z], [-f.W * rw * .8, f.hip + f.H * rh * .86, z + .06], [0, f.hip + f.H * rh * 1.12 + f.arch * f.L, z + .1], [f.W * rw * .8, f.hip + f.H * rh * .86, z + .06], [f.W * rw * 1.02, f.hip - .1, z]], [[0, .05, .2], [.5, .1, .27], [1, .05, .2]], {sides: 9, steps: 18, up: [0, 0, -1], paint: bone, coat: COAT.shell, hollow: () => .85}); }
    s.crown(s.spine(f, 9, .9, .75));
  } else s.crown(s.spine(f, l.plan === 'poing' ? 12 : 17, l.plan === 'poing' ? 1.5 : 1.35));
  const at = s.neck(f), k = f.skull, rig: Rig = {kind: RIG.head, weight: () => 1};
  s.head(at, k);
  if (l.plan === 'defenses') {
    const pairs = 1 + l.head % 2, wide = s.g('tusk', .7, 1.3);
    for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) m.tube([[e * .42 * k, at[1] - .3 * k, at[2] - .5 * k], [e * (1 + .5 * i) * k * wide, at[1] - (1.5 - .4 * i) * k, at[2] - 1.7 * k], [e * (.9 + .5 * i) * k * wide, at[1] - (1.4 - .5 * i) * k, at[2] - 3 * k], [e * .4 * k * wide, at[1] - (.5 - .5 * i) * k, at[2] - 3.7 * k]], [[0, .2 * k], [.5, .15 * k], [1, .02 * k]], {sides: 10, steps: 18, paint: bone, coat: COAT.horn, rig});
    // A coat that reaches the knees.
    for (let i = 0; i < 26; i++) for (const e of [-1, 1]) { const z = (i / 25 - .5) * 1.75 * f.L, [rw] = radii(f.rows)((1 - z / f.L) / 2); m.leaf([e * f.W * rw * .92, f.hip + f.H * .12, z], [e * .5, -.7, .06 * Math.sin(i * 5)], [e, .4, 0], (.95 + .45 * ((i * .618) % 1)) * f.H, .1, {paint: (t: number) => skin.clone().lerp(new T.Color(l.hues[1]), .5 * t), coat: COAT.crest, both: true, rows: 5, fall: .9, ao: .5, rig: {kind: RIG.sway, phase: i, power: .16}}); }
  }
  if (l.plan === 'belier') for (const e of [-1, 1]) {
    const c = s.g('curl', .8, 1.3), h: V = [e * .55 * k, at[1] + .45 * k, at[2] + .1 * k];
    m.tube([h, [e * 1.35 * k, h[1] + .5 * k * c, h[2] + .5 * k], [e * 1.75 * k, h[1] - .5 * k, h[2] + .5 * k * c], [e * 1.5 * k, h[1] - 1.2 * k, h[2] - .7 * k], [e * 1.15 * k, h[1] - .8 * k, h[2] - 1.8 * k * c]], [[0, .4 * k], [.4, .31 * k], [.8, .16 * k], [1, .02 * k]], {sides: 11, steps: 26, paint: bone, coat: COAT.horn, shape: t => 1 + .07 * Math.sin(t * 110), rig});
  }
}
/** A spine that carries arches over an open heart. */
function arches(s: Builder, f: Frame, b: TitanBuild) {
  const {m, bone, l} = s, n = 7 + Math.round(s.g('arches', 0, 3)), deep = s.g('deep', 1.2, 1.7), glow = new T.Color(l.hues[2]);
  s.trunk(f); s.tail(f); b.limbs.forEach(x => s.pillar(x, 'bone'));
  for (const z of [-.7, .66]) m.ball([0, f.hip, z * f.L], [f.W * 1.7, f.H * 1.9, f.L * .24], {sides: 16, steps: 10, paint: s.skin});
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), z = (u - .5) * 1.06 * f.L, k = .7 + .5 * Math.sin(Math.PI * (.1 + .8 * u)), y = f.hip + f.arch * f.L * (1 - (z / f.L) ** 2);
    for (const e of [-1, 1]) m.tube([[0, y + .16, z], [e * .85 * k, y + .1, z + .05], [e * 1.12 * k, y - deep * .5 * k, z + .12], [e * .7 * k, y - deep * k, z], [e * .16 * k, y - deep * 1.08 * k, z - .12]], [[0, .13], [.4, .085, .12], [.8, .06, .09], [1, .015]], {sides: 8, steps: 20, paint: bone, coat: COAT.horn});
    m.spike([0, y + .2, z], [0, y + (.75 + .35 * k) * s.g('spire', .5, 1.2), z + .4], .12, {paint: bone, sides: 7});
  }
  // Inside the arches beats what light is left in it.
  m.ball([0, f.hip - deep * .42, -.05], [.42, .52, f.L * .42], {sides: 16, steps: 12, paint: glow, coat: COAT.flesh, glow: (t, a) => .55 + .3 * Math.sin(t * 20) * Math.cos(a * 3), shape: d => 1 + .13 * Math.sin(d.z * 11) * Math.cos(d.x * 5)});
  for (let i = 0; i < 8; i++) { const a = i * 2.4, z = (i / 7 - .5) * f.L * .8; m.tube([[Math.sin(a) * .3, f.hip - deep * .42 + Math.cos(a) * .3, z * .7], [Math.sin(a) * .7, f.hip - deep * .3 + Math.cos(a) * .3, z], [Math.sin(a) * .2, f.hip + .1, z * 1.1]], [[0, .05], [.5, .03], [1, .04]], {sides: 5, steps: 7, paint: s.skin, coat: COAT.flesh, glow: .1}); }
  if (l.ornament !== 7) s.crown(s.spine({...f, W: f.W * 1.1}, 9, 1, .7));
  s.head(s.neck(f), f.skull);
}
function strider(s: Builder, b: TitanBuild) {
  const {m, skin, crest, bone, l} = s, h = b.hip, wide = s.g('disc', 1, 1.4), tall = s.g('disc/tall', .5, .95), folds = 5 + Math.round(s.g('folds', 0, 4));
  m.ball([0, h + .1, .1], [wide, tall, wide * 1.25], {sides: 30, steps: 18, paint: skin, shape: d => 1 + .05 * Math.cos(Math.atan2(d.x, d.z) * folds) * (1 - Math.abs(d.y)) - (d.y < -.3 ? .25 * (-d.y - .3) : 0), hollow: t => 1 - .55 * t});
  b.limbs.forEach(x => s.arch(x));
  // Long feelers taste the canopy as it goes by.
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .35 + .5 * ((i * .618) % 1), long = h * (.25 + .4 * ((i * .377) % 1)); m.tube([[Math.sin(a) * r, h - .3, Math.cos(a) * r], [Math.sin(a) * r * 1.1, h - .3 - long * .5, Math.cos(a) * r * 1.1], [Math.sin(a) * r * .9, h - .3 - long, Math.cos(a) * r * .9]], [[0, .06], [.7, .025], [.94, .05], [1, .01]], {sides: 6, steps: 12, paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.flesh, glow: t => t > .86 ? .8 : .03, rig: {kind: RIG.sway, phase: a, power: .5}}); }
  s.crown(s.dome([0, h + .1, .1], [wide, tall, wide * 1.25], 13, 1, .85));
  const f: Frame = {L: wide * .9, W: .5, H: .4, hip: h, rows: stout, arch: 0, neck: {length: .5, rise: -.35, width: .28}, skull: .46, tail: 0};
  s.head(s.neck(f), f.skull);
  if (l.eyes > 4) for (const e of [-1, 1]) m.spike([e * .5, h + .3, -wide * .8], [e * 1.6, h + 1.1, -wide * 1.7], .12, {paint: bone, bend: [e * .2, .3, 0]});
}
function coils(s: Builder) {
  const {m, skin, l, crest, bone} = s, wave: Rig = {kind: RIG.wave, power: .3}, rise = s.g('rise', 2.2, 3.2), loop = s.g('loop', .9, 1.9), y = .5;
  const path: V[] = [[0, rise, -2], [0, rise * .62, -1.35], [0, y + .1, -.9], [0, y - .05, .1], [0, y - .1, 1.1], [0, y + loop, 2.05], [0, y - .12, 3], [0, .3, 4], [0, .24, 5], [0, .1, 6.2]];
  const line = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)), false, 'centripetal'), rows: Profile = [[0, .3, .32], [.14, .36, .42], [.32, .56, .54], [.55, .52, .5], [.75, .34, .32], [.9, .2, .17], [1, .02]];
  // Belly plates below, scales in rows above.
  m.tube(path, rows, {sides: 24, steps: 84, paint: (_, a) => skin.clone().lerp(bone, .55 * Math.max(0, -Math.cos(a)) ** 2), shape: (t, a) => 1 + .07 * Math.max(0, Math.cos(a)) ** 10 + .02 * Math.sin(t * 210) * Math.max(0, -Math.cos(a)) - .012 * Math.sin(t * 150) * flank(a), hollow: (_, a) => .5 + .5 * back(a), rig: wave});
  const read = radii(rows), v = new T.Vector3(), n = 30;
  for (let i = 0; i < n; i++) {
    const t = .1 + .8 * i / n, k = .6 + .9 * Math.sin(Math.PI * t), [w, h] = read(t), rig: Rig = {...wave, weight: () => t}; line.getPoint(t, v);
    if (l.ornament === 7 || i % 3) m.tube([[0, v.y + h * .8, v.z], [0, v.y + h + .22 * k, v.z + .12], [0, v.y + h + .5 * k, v.z + .34]], [[0, .05, .16 * k], [.5, .03, .12 * k], [1, .006]], {sides: 7, steps: 5, up: [0, 0, -1], paint: (q: number) => mixed(l.hues[0], l.hues[2], .15 + .5 * q), coat: l.tail % 2 ? COAT.crest : COAT.horn, rig});
    else for (const e of [-1, 1]) m.leaf([e * w * .8, v.y, v.z], [e, .2, .5], [0, 1, 0], .6 * k, .16, {paint: (q: number) => skin.clone().lerp(crest, q), coat: COAT.crest, rig, both: true, rows: 4, ao: .6});
  }
  m.nape = [rise * .7, -1.6];
  const at: V = [0, rise + .06, -2.25]; s.head(at, .56);
  if (l.eyes > 2) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) m.leaf([e * .3, rise - .1 - .22 * i, -1.85 + .16 * i], [e, .25, .35], [0, .4, -1], 1.05 - .16 * i, .24, {paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.crest, rig: {kind: RIG.head, weight: () => .7 - .15 * i}, both: true, rows: 5, ao: .6, fold: .5});
}
/** Rooted, it opens as a well does: rings of teeth, petals of flesh. */
function maw(s: Builder) {
  const {m, skin, crest, bone, dark, l} = s, tall = s.g('tall', 4.4, 6), lean_ = s.g('lean', .5, 1.5), petals = 3 + l.head + Math.round(s.g('petal', 0, 2)), glow = new T.Color(l.hues[2]), rig: Rig = {kind: RIG.sway, phase: 0, power: .22};
  const top: V = [0, tall, -lean_], path: V[] = [[0, -.3, .1], [0, tall * .3, .22], [0, tall * .7, -.05], top];
  m.tube(path, [[0, 1.02], [.16, .84], [.5, .66], [.82, .74], [1, .82]], {sides: 26, steps: 46, up: [0, 0, 1], paint: (t: number) => skin.clone().lerp(new T.Color(l.hues[1]), .35 * t), shape: (t, a) => 1 + .045 * Math.sin(t * 64) + .03 * Math.cos(a * petals), hollow: (t, a) => .7 + .24 * Math.sin(t * 64) + .06 * Math.cos(a * petals), rig});
  const all: Rig = {...rig, weight: () => 1};
  m.ball([top[0], top[1] + .02, top[2]], [.74, .2, .74], {sides: 20, steps: 8, paint: glow, coat: COAT.flesh, glow: .5, rig: all, shape: d => 1 - .5 * Math.max(0, d.y)});
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI + ring * .22, r = .74 - .19 * ring; m.spike([top[0] + Math.sin(a) * r, top[1] + .06, top[2] - Math.cos(a) * r], [top[0] + Math.sin(a) * r * .55, top[1] + .42 - .1 * ring, top[2] - Math.cos(a) * r * .55], .055, {paint: bone, rig: all, sides: 5}); }
  for (let i = 0; i < petals; i++) {
    const a = i / petals * 2 * Math.PI, at: V = [top[0] + Math.sin(a) * .74, top[1], top[2] - Math.cos(a) * .74], lobe: Rig = {kind: RIG.lobe, at, phase: a, power: 1.1};
    m.leaf(at, [Math.sin(a) * .5, 1, -Math.cos(a) * .5], [-Math.sin(a), .5, Math.cos(a)], 1.75, 2.1 / petals, {paint: (t: number) => mixed(l.hues[0], l.hues[2], .2 + .5 * t), coat: COAT.flesh, rows: 9, fall: -.5, fold: .5, both: true, rig: lobe, ao: .5, glow: .05});
    for (let j = 0; j < 4; j++) m.spike([at[0] + Math.sin(a) * .2 * j, at[1] + .4 + .38 * j, at[2] - Math.cos(a) * .2 * j], [at[0] + Math.sin(a) * (.2 * j - .32), at[1] + .5 + .38 * j, at[2] - Math.cos(a) * (.2 * j - .32)], .05, {paint: bone, rig: {...lobe, weight: () => .2 + .2 * j}, sides: 5});
  }
  // The ground it broke to come out.
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 1.02 + .5 * ((i * .618) % 1), k = .22 + .3 * ((i * .377) % 1); m.ball([Math.sin(a) * r, k * .2, -Math.cos(a) * r], [k, k * .8, k * .9], {sides: 8, steps: 5, paint: rock.clone().lerp(dark, .25 * (i % 3)), coat: COAT.shell, shape: d => 1 + .2 * Math.sin(d.x * 6 + i) * Math.cos(d.z * 5)}); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5, r = s.g('root', 1.6, 2.6); m.tube([[Math.sin(a) * .7, .5, -Math.cos(a) * .7], [Math.sin(a + .2) * r * .7, .42, -Math.cos(a + .2) * r * .7], [Math.sin(a + .1) * r, -.1, -Math.cos(a + .1) * r]], [[0, .24], [.5, .15], [1, .04]], {sides: 8, steps: 12, paint: (t: number) => skin.clone().lerp(crest, .4 * t), coat: COAT.flesh}); }
  if (l.ornament !== 7) s.crown(Array.from({length: 11}, (_, i) => { const t = .16 + .045 * i, a = i * 2.4, r = .74; return {p: [Math.sin(a) * r, tall * t, .16 - Math.cos(a) * r] as V, n: [Math.sin(a), .5, -Math.cos(a)] as V, k: .42}; }));
}
function fortress(s: Builder, b: TitanBuild) {
  const {m, skin, bone, eye, dark, l} = s, h = b.hip, wide = s.g('wide', 1.55, 2), tall = s.g('tall', .95, 1.55), long = s.g('long', 1.1, 1.5), points = 5 + Math.round(s.g('points', 0, 5)), c: V = [0, h + .22, .15];
  m.ball(c, [wide, tall, long], {sides: 38, steps: 20, coat: COAT.shell, paint: (t: number, a) => skin.clone().lerp(new T.Color(l.hues[1]), .3 + .3 * Math.cos(a * points) * t), shape: d => (d.y < -.08 ? .8 : 1) + .09 * Math.max(0, 1 - Math.abs(d.y + .02) * 5) * Math.cos(Math.atan2(d.x, d.z) * points) ** 2 + .035 * Math.sin(d.x * 11) * Math.cos(d.z * 10), hollow: t => t > .55 ? .32 : 1 - .3 * t});
  b.limbs.forEach(x => s.arch(x));
  const big = s.g('claw', .8, 1.25), odd = l.tail % 2 ? 1.35 : 1;
  for (const e of [-1, 1]) {
    const k = big * (e > 0 ? odd : 1 / Math.sqrt(odd)), at: V = [e * wide * .72, h, -long * .7], arm: Rig = {kind: RIG.arm, at, phase: e > 0 ? 0 : Math.PI, power: .22}, whole: Rig = {...arm, weight: () => 1}, el: V = [e * (wide + .75 * k), h + .35, -long - .35], wr: V = [e * (wide * .72), h - .1, -long - 1.25 * k];
    m.tube([at, el, wr], [[0, .3 * k], [.45, .34 * k], [.6, .24 * k], [1, .34 * k]], {sides: 13, steps: 18, paint: skin, coat: COAT.shell, rig: {...arm, weight: () => 1}});
    m.ball([wr[0], wr[1], wr[2] - .4 * k], [.42 * k, .52 * k, .72 * k], {sides: 16, steps: 11, paint: skin, coat: COAT.shell, rig: whole, shape: d => 1 + .05 * Math.cos(d.z * 14)});
    for (const u of [-1, 1]) m.tube([[wr[0], wr[1] + u * .24 * k, wr[2] - .8 * k], [wr[0] - e * .1 * k, wr[1] + u * .5 * k, wr[2] - 1.5 * k], [wr[0] - e * .2 * k, wr[1] + u * .07 * k, wr[2] - 2.15 * k]], [[0, .3 * k, .24 * k], [.5, .22 * k, .2 * k], [1, .02 * k]], {sides: 10, steps: 14, paint: (t: number) => skin.clone().lerp(bone, t), coat: COAT.shell, rig: whole});
    const stalk: V = [e * .4, h + tall * .6, -long * .95], ball: V = [e * .55, stalk[1] + .5, stalk[2] - .28], head: Rig = {kind: RIG.sway, phase: e, power: .08};
    m.tube([stalk, ball], [[0, .09], [1, .07]], {sides: 7, steps: 4, paint: skin, rig: head}); m.ball(ball, [.15, .17, .15], {sides: 9, steps: 7, paint: dark, coat: COAT.flesh, rig: {...head, weight: () => 1}}); m.ball([ball[0], ball[1] + .03, ball[2] - .07], [.1, .1, .1], {sides: 7, steps: 5, paint: eye, coat: COAT.flesh, glow: 1.2, rig: {...head, weight: () => 1}});
    for (let i = 0; i < 3; i++) m.spike([e * (.12 + .13 * i), h - .12, -long * .98], [e * (.05 + .09 * i), h - .5, -long * 1.12], .06, {paint: bone, bend: [e * .08, -.05, -.12]});
  }
  s.crown(s.dome(c, [wide * .98, tall * 1.03, long * .98], 22, 1.12, .95));
}
/** A pillar of polyps that pulls itself along the ground. */
function reef(s: Builder, b: TitanBuild) {
  const {m, skin, crest, l, eye} = s, glow = new T.Color(l.hues[2]), h = s.g('pillar', 3.2, 4.3), waist = s.g('waist', .5, .78), arms = 5 + Math.round(s.g('arms', 0, 4));
  m.tube([[0, .9, 0], [0, 1.7, 0], [.12, h * .7, .06], [0, h, 0]], [[0, .5], [.16, 1.02], [.42, waist], [.8, waist * .9], [1, waist * 1.35]], {sides: 26, steps: 34, up: [0, 0, 1], paint: skin, shape: (t, a) => 1 + .08 * Math.cos(a * (arms + 3) + t * 3) + .03 * Math.sin(t * 50), hollow: (t, a) => .72 + .28 * Math.cos(a * (arms + 3) + t * 3) ** 2});
  b.limbs.forEach(x => s.arch(x, true));
  m.ball([0, h + .05, 0], [waist * 1.3, .3, waist * 1.3], {sides: 20, steps: 8, paint: glow, coat: COAT.flesh, glow: .45, shape: d => 1 + .1 * Math.cos(Math.atan2(d.x, d.z) * 9)});
  for (let i = 0; i < arms; i++) {
    const a = i / arms * 2 * Math.PI + .3, r = waist * 1.15, sway: Rig = {kind: RIG.sway, phase: a * 2, power: .3}, out = s.g('spread', 1.1, 1.9), up = s.g('reach', 1, 2), p: V = [Math.sin(a) * r, h, -Math.cos(a) * r], q: V = [Math.sin(a) * (r + out * .7), h + up * .5, -Math.cos(a) * (r + out * .7)], e: V = [Math.sin(a + .2) * (r + out), h + up, -Math.cos(a + .2) * (r + out)];
    m.tube([p, q, e], [[0, .26], [.5, .16], [1, .07]], {sides: 10, steps: 14, paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.flesh, rig: sway, shape: t => 1 + .06 * Math.sin(t * 40)});
    for (let j = 0; j < 5; j++) { const b2 = a + (j - 2) * .42; m.leaf(e, [Math.sin(b2) * .8, .7, -Math.cos(b2) * .8], [-Math.sin(b2), .4, Math.cos(b2)], .75, .1, {paint: (t: number) => crest.clone().lerp(glow, t), coat: COAT.crest, both: true, rows: 5, fall: .7, glow: .12, rig: {...sway, weight: () => 1}}); }
  }
  for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1.75 + (h - 2.1) * ((i * .618) % 1), r = waist * 1.02, k = .09 + .07 * ((i * .377) % 1); m.ball([Math.sin(a) * r, y, -Math.cos(a) * r], [k, k, k], {sides: 8, steps: 6, paint: i % 3 ? skin : s.dark, coat: COAT.flesh}); if (i % 3 === 0) m.ball([Math.sin(a) * (r + k * .6), y, -Math.cos(a) * (r + k * .6)], [k * .6, k * .6, k * .6], {sides: 6, steps: 5, paint: eye, coat: COAT.flesh, glow: 1.1}); }
  s.crown(Array.from({length: 14}, (_, i) => { const a = i * 2.4, y = 1.65 + (h - 2) * ((i * .377) % 1), r = waist * .98; return {p: [Math.sin(a) * r, y, -Math.cos(a) * r] as V, n: [Math.sin(a) * .9, .6, -Math.cos(a) * .9] as V, k: .6}; }));
}
/** Aloft: a bell with an inner garden, trailing curtains the length of a street. Drawn around 0. */
function drift(s: Builder) {
  const {m, skin, crest, l, eye} = s, folds = 8 + Math.round(s.g('folds', 0, 8)), tall = s.g('tall', .45, .9), glow = mixed(l.hues[0], l.hues[2], .4), tiers = 1 + l.head % 3, sag = s.g('sag', .1, .3);
  for (let k = 0; k < tiers; k++) {
    const w = 1 - .26 * k, y = -.3 * k, rows: [number, number][] = [[.02, tall], [.3, .97 * tall], [.62, .8 * tall], [.88, .48 * tall], [1, .12 * tall], [.97, -sag * .5], [.84, -.02], [.55, .3 * tall], [.2, .5 * tall], [.02, .56 * tall]].map(([r, v]) => [r * w, v * w + y]);
    m.turned([0, 0, 0], [...rows].reverse() as [number, number][], {sides: 44, paint: (t: number) => t > .5 ? glow.clone().lerp(skin, .45) : crest, coat: COAT.flesh, glow: t => .06 + .2 * bump(t, .55, .1), shape: (t, a) => 1 + .06 * Math.cos(a * folds) * bump(t, .5, .3), hollow: (t, a) => .55 + .35 * t + .1 * Math.cos(a * folds)});
  }
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .3 : 0; m.ball([Math.sin(a) * r, .1 * tall - .1 * (i % 2), Math.cos(a) * r], [.12, .16, .12], {sides: 10, steps: 7, paint: eye, coat: COAT.flesh, glow: .9}); }
  for (let i = 0; i < folds; i++) { const a = i / folds * 2 * Math.PI, r = .92, long = (1.3 + 1.1 * ((i * .618) % 1)) * s.g('trail', .8, 1.7); m.tube([[Math.sin(a) * r, -.02, Math.cos(a) * r], [Math.sin(a) * r * .85, -long * .45, Math.cos(a) * r * .85], [Math.sin(a) * r * .7, -long, Math.cos(a) * r * .7]], [[0, .035], [.5, .016], [1, .004]], {sides: 6, steps: 16, paint: (t: number) => glow.clone().lerp(crest, t), coat: COAT.flesh, glow: t => .55 * t, rig: {kind: RIG.sway, phase: a * 2, power: .55}}); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; m.leaf([Math.sin(a) * .22, -.2 * (tiers - 1), Math.cos(a) * .22], [Math.sin(a) * .3, -1, Math.cos(a) * .3], [Math.sin(a), .2, Math.cos(a)], 1.9 * s.g('trail', .8, 1.7), .17, {paint: (t: number) => crest.clone().lerp(glow, t), coat: COAT.crest, rig: {kind: RIG.sway, phase: i, power: .45}, fall: .2, rows: 16, wave: .7, both: true, ao: .6, glow: .06}); }
  s.crown(s.dome([0, .04 * tall, 0], [.92, .95 * tall, .92], l.ornament === 7 ? 0 : 15, .95, .3));
}
/** A ray of the high air, with its passengers. */
function sail(s: Builder) {
  const {m, skin, crest, l} = s, span = s.g('span', 1.7, 2.5), sweep = s.g('sweep', .1, .9), chord = s.g('chord', .5, .85), f: Frame = {L: 1.1, W: .34, H: .25, hip: 0, rows: lean, arch: .05, neck: {length: .3, rise: 0, width: .19}, skull: .2, tail: 2.4};
  s.trunk(f); s.head(s.neck(f), f.skull); s.tail(f);
  const belly = mixed(l.hues[0], '#e8dcc4', .4);
  for (const e of [-1, 1]) {
    const n = 14, rig = (u: number): Rig => ({kind: RIG.wing, at: [e * .2, .03, 0], power: e * .55, weight: () => u});
    // Panels overlap into one wing, thick at its root and thin at its edge.
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = e * (.2 + span * u), z = -.55 + sweep * u * u + .35 * u ** 3, deep = chord * 2 * (1 - u ** 1.7 * .86); for (const side of [1, -1]) m.leaf([x, .05 * side * (1 - u), z], [e * .06, 0, 1], [0, side, 0], deep, span / n * .72, {paint: side > 0 ? (t: number) => skin.clone().lerp(crest, .55 * t * u + .1) : belly, coat: COAT.skin, rows: 7, fall: 0, fold: 0, wide: t => 1 - .12 * t, rig: rig(u), ao: .8}); }
    m.tube([[e * .15, .02, -.5], [e * (.2 + span * .5), .05, -.58 + sweep * .25], [e * (.2 + span), .02, -.2 + sweep]], [[0, .13, .1], [.5, .07], [1, .012]], {sides: 9, steps: 18, paint: skin, rig: {kind: RIG.wing, at: [e * .2, .03, 0], power: e * .55}});
    for (let i = 0; i < 5; i++) m.tube([[e * .2, -.12, -.3 + .22 * i], [e * .24, -.5, -.2 + .24 * i], [e * .2, -1.1 - .2 * (i % 2), .1 + .25 * i]], [[0, .03], [1, .005]], {sides: 5, steps: 9, paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.flesh, glow: t => .4 * t, rig: {kind: RIG.sway, phase: i + e, power: .4}});
  }
  s.crown(s.spine(f, l.ornament === 7 ? 5 : 11, 1.1, .4));
}

export function titanBody(l: Titan, detail = 1, bare = false) {
  const s = new Builder(l, detail, bare), b = titanBuild(l), f = frameOf(l);
  ({serpent: () => coils(s), abime: () => maw(s), brumes: () => strider(s, b), bastion: () => fortress(s, b), recif: () => reef(s, b), cloche: () => drift(s), voilure: () => sail(s), ossuaire: () => arches(s, f, b)} as Record<string, () => void>)[l.plan]?.();
  if (['longcou', 'montagne', 'poing', 'defenses', 'belier'].includes(l.plan)) quadruped(s, f, b);
  s.knots(b);
  return s.m.done();
}
