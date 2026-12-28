import * as T from 'three';
import {Morph, COAT, RIG, back, bump, flank, radii, type Profile, type Rig, type V} from './exoMorph';
import {gene, type Beast, type Titan} from './exoLineages';
import campaign from './data/exoCampaignBeasts.json';

/** Metres, feet at 0, facing -z. The frame keeps its own measures: rules, camera and weak points read them. */
export type Frame = {
  /** Half length, half width and half height of the trunk, height of its middle. */
  L: number; W: number; H: number; hip: number; rows: Profile; arch: number;
  neck: {length: number; rise: number; width: number}; skull: number; tail: number;
};
export const lean: Profile = [[0, .02], [.05, .34, .36], [.19, .72, .66], [.35, .6, .55], [.5, .66, .68], [.69, .84, .88], [.84, .76, .8], [.95, .46, .5], [1, .02]];
export const stout: Profile = [[0, .02], [.06, .5, .48], [.25, .86, .8], [.47, .98, .88], [.68, .9, .9], [.83, .7, .82], [.95, .42, .5], [1, .02]];
const frames: Record<string, Frame> = {
  rodeur: {L: 1.04, W: .4, H: .44, hip: .9, rows: lean, arch: .04, neck: {length: .36, rise: .1, width: .25}, skull: .29, tail: 1.3},
  griffeur: {L: .98, W: .36, H: .43, hip: 1.02, rows: lean, arch: .07, neck: {length: .42, rise: .2, width: .23}, skull: .28, tail: 1.2},
  dresse: {L: .78, W: .34, H: .4, hip: 1.42, rows: lean, arch: .05, neck: {length: .56, rise: .42, width: .19}, skull: .29, tail: 1.75},
  bossu: {L: .94, W: .47, H: .5, hip: 1.08, rows: stout, arch: .02, neck: {length: .4, rise: .12, width: .3}, skull: .27, tail: .6},
  colosse: {L: 1.12, W: .56, H: .6, hip: 1.5, rows: stout, arch: .08, neck: {length: 1.45, rise: 1.25, width: .29}, skull: .25, tail: 1.2},
  carapace: {L: .92, W: .62, H: .34, hip: .62, rows: stout, arch: 0, neck: {length: .3, rise: -.04, width: .24}, skull: .24, tail: .55},
  galopeur: {L: .84, W: .28, H: .36, hip: 1.34, rows: lean, arch: .05, neck: {length: .66, rise: .55, width: .16}, skull: .21, tail: .5},
  bondisseur: {L: .62, W: .3, H: .38, hip: 1.02, rows: [[0, .02], [.07, .66, .7], [.3, .98, 1], [.6, .7, .74], [.86, .5, .56], [1, .02]], arch: .1, neck: {length: .36, rise: .3, width: .17}, skull: .22, tail: 1.35},
  echassier: {L: .56, W: .34, H: .4, hip: 1.86, rows: stout, arch: .06, neck: {length: .86, rise: .5, width: .13}, skull: .21, tail: .5},
  trotteur: {L: .8, W: .36, H: .4, hip: .86, rows: stout, arch: .06, neck: {length: .22, rise: .1, width: .24}, skull: .3, tail: .8},
};
/** Skull and rows of the campaign beasts, whose other measures stand with their species. */
const kinRows: Record<string, [Profile, number]> = {'hell-hound-stalker': [lean, .31], 'cryostalker-alpha': [lean, .35], 'razorback-grazer': [stout, .27], 'amber-mire-lurker': [stout, .27], 'volcanic-ashmaw': [stout, .3], 'kalisk-juvenile': [stout, .33], 'river-ghost-brute': [stout, .2], 'canopy-razorwing': [lean, .17], 'lv1201-winged-vermin': [stout, .19]};
/** The measures of a trunk: its plan, or its own when the species comes from the campaign. */
export function beastFrame(l: Pick<Beast, 'plan' | 'kin'>): Frame | undefined {
  if (!l.kin) return frames[l.plan];
  const [rows, skull] = kinRows[l.kin] ?? [lean, .3];
  return {...campaign.beasts[l.kin].frame, rows, skull, neck: {length: 0, rise: 0, width: 0}, tail: 0};
}
export const mixed = (a: string, b: string, k: number) => new T.Color(a).lerp(new T.Color(b), k);

export class Sculptor {
  readonly m: Morph;
  readonly skin: T.Color;
  readonly bone: T.Color;
  readonly crest: T.Color;
  readonly dark = new T.Color(0x14100e);
  readonly eye: T.Color;
  constructor(readonly l: Beast | Titan, detail: number) {
    this.m = new Morph(detail);
    this.skin = new T.Color(l.hues[0]);
    this.bone = mixed('#c9b48c', l.hues[0], .3 * gene(l, 'bone'));
    this.crest = mixed(l.hues[2], l.hues[1], .58);
    this.eye = new T.Color(l.hues[2]);
  }
  g(key: string, lo = 0, hi = 1) { return lo + (hi - lo) * gene(this.l, key); }

  trunk(f: Frame) {
    const {L, W, H, hip} = f, ribs = this.g('ribs', 0, .035), hump = this.g('hump', -.04, .24), waist = this.g('waist', 0, .16);
    this.m.tube([[0, hip - .06 * L, L], [0, hip + f.arch * L, .35 * L], [0, hip + f.arch * L * .7, -.4 * L], [0, hip + .02, -L]], f.rows.map(([t, w, h]) => [t, w * W, (h ?? w) * H]), {
      sides: 22, steps: 30, paint: this.skin,
      shape: (t, a) => 1 + hump * bump(t, .72, .17) * back(a) ** 3 + .15 * bump(t, .2, .11) * flank(a) + .09 * Math.max(0, Math.cos(a)) ** 14
        - waist * bump(t, .38, .13) * flank(a) - ribs * Math.sin(t * 84) * bump(t, .58, .15) * flank(a) ** 3,
      hollow: (t, a) => (.54 + .46 * back(a)) * (1 - .18 * bump(t, .4, .1) * flank(a)),
    });
  }
  /** Returns the place and the scale of the skull. */
  neck(f: Frame): V {
    const {L, W, H, hip, neck: n} = f, from: V = [0, hip + H * .16, -L * .5], to: V = [0, hip + H * .3 + n.rise, -L - n.length * .62];
    this.m.nape = [hip + H * .15, -L * .8];
    const bow = n.length * .22;
    this.m.tube([from, [0, (from[1] + to[1]) / 2 - bow * .4, (from[2] + to[2]) / 2 - bow * .7], [0, to[1] - .02, to[2] + n.width * .2], [0, to[1], to[2] - .04]],
      [[0, W * .6, H * .62], [.42, n.width * 1.08, n.width * 1.18], [.75, n.width * .84, n.width * .92], [1, n.width * .6, n.width * .62]],
      {sides: 16, steps: 14, paint: this.skin, shape: (t, a) => 1 + .05 * Math.sin(t * 40) * flank(a) * .4, hollow: (_, a) => .56 + .44 * back(a), rig: {kind: RIG.head, weight: t => t ** 1.3}});
    return to;
  }

  protected jaw(at: V, s: number, length: number, width: number, teeth: number) {
    const hinge: V = [0, at[1] - .3 * s, at[2] + .15 * s], rig: Rig = {kind: RIG.jaw, at: hinge, power: 1, weight: () => 1};
    this.m.tube([[0, at[1] - .36 * s, at[2] + .3 * s], [0, at[1] - .46 * s, at[2] - .5 * length * s], [0, at[1] - .42 * s, at[2] - length * s]],
      [[0, .5 * width * s, .3 * s], [.4, .62 * width * s, .23 * s], [.85, .36 * width * s, .15 * s], [1, .03 * s]], {sides: 12, steps: 9, paint: this.skin, hollow: (_, a) => .5 + .3 * back(a), rig});
    for (let i = 0; i < teeth; i++) for (const e of [-1, 1]) {
      const u = i / teeth, x = e * width * (.5 - .22 * u) * s, z = at[2] - (.1 + u * .86) * length * s;
      this.m.spike([x, at[1] - .3 * s, z], [x * .96, at[1] - (.12 - .1 * (i % 2)) * s, z - .03 * s], .045 * s, {paint: this.bone, rig, sides: 5});
    }
  }
  protected eyes(at: V, s: number, x: number, y: number, z: number, glow = 1.2) {
    const n = this.l.eyes / 2, rig: Rig = {kind: RIG.head, weight: () => 1};
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
      const r = (n > 1 ? .085 : .105) * s * (1 - .16 * i), p: V = [at[0] + e * (x - .07 * i) * s, at[1] + (y + .12 * i) * s, at[2] - (z - .2 * i) * s];
      this.m.ball(p, [r * .8, r, r * 1.15], {sides: 8, steps: 6, paint: this.dark, coat: COAT.flesh, rig});
      this.m.ball([p[0] + e * r * .42, p[1] + r * .12, p[2] - r * .42], [r * .56, r * .56, r * .56], {sides: 6, steps: 4, paint: this.eye, coat: COAT.flesh, glow, rig});
      // Heavy lid.
      this.m.ball([p[0] - e * r * .2, p[1] + r * .6, p[2] + r * .1], [r * 1.15, r * .55, r * 1.6], {sides: 7, steps: 4, paint: this.skin, rig});
    }
  }
  /** Eight kinds of head share a neck, not a silhouette. */
  head(at: V, s: number) {
    const {m, skin, bone, crest} = this, rig: Rig = {kind: RIG.head, weight: () => 1}, [, y, z] = at, long = this.g('muzzle', .86, 1.22), kind = this.l.head;
    const at2 = (dx: number, dy: number, dz: number): V => [dx * s, y + dy * s, z - dz * s];
    const skull = (rows: Profile, path: readonly V[], shape: (t: number, a: number) => number, sides = 18) =>
      m.tube(path, rows.map(([t, w, h]) => [t, w * s, (h ?? w) * s]), {sides, steps: 22, paint: skin, shape, hollow: (t, a) => (.56 + .44 * back(a)) * (1 - .3 * bump(t, .52, .07) * flank(a) ** 3), rig});
    if (kind === 0 || kind === 7) {
      skull([[0, .2], [.13, .74, .68], [.32, .94, .82], [.5, .78, .66], [.7, .5, .42], [.88, .42, .32], [1, .03]], [at2(0, .06, -.8), at2(0, .1, 0), at2(0, -.02, .8 * long), at2(0, -.18, 1.75 * long)],
        (t, a) => 1 + .34 * bump(t, .46, .06) * bump(flank(a), .75, .25) * back(a) - .26 * bump(t, .56, .05) * bump(flank(a), .85, .22) * back(a));
      for (let i = 0; i < 6; i++) for (const e of [-1, 1]) m.spike(at2(e * (.4 - .03 * i), -.3 - .02 * i, (.55 + .2 * i) * long), at2(e * (.38 - .03 * i), -.5 - (i === 4 ? .28 : .08 * (i % 2)), (.57 + .2 * i) * long), .055 * s, {paint: bone, rig, sides: 5});
      this.jaw(at, s, 1.6 * long, 1, 6);
      this.eyes(at, s, .56, .3, .42);
    } else if (kind === 1) {
      skull([[0, .22], [.16, .74, .8], [.4, .76, .82], [.62, .56, .6], [.8, .6, .52], [.94, .5, .42], [1, .04]], [at2(0, .1, -.7), at2(0, .1, .1), at2(0, -.12, .9 * long), at2(0, -.36, 1.6 * long)],
        (t, a) => 1 - .14 * bump(t, .44, .06) * bump(flank(a), .95, .2) + .1 * bump(t, .85, .08) * flank(a));
      for (const e of [-1, 1]) {
        m.ball(at2(e * .26, -.14, 1.5 * long), [.09 * s, .07 * s, .05 * s], {sides: 6, steps: 4, paint: this.dark, coat: COAT.flesh, rig});
        m.leaf(at2(e * .6, .4, -.2), [e, .5, .35], [0, .3, -1], .75 * s, .2 * s, {paint: skin, coat: COAT.skin, rig, fold: .5, fall: .7, rows: 4, both: true});
      }
      this.jaw(at, s * .92, 1.3 * long, .8, 0);
      this.eyes(at, s, .66, .28, .25, .25);
    } else if (kind === 2) {
      skull([[0, .2], [.22, .74, .76], [.5, .72, .7], [.75, .5, .48], [1, .05]], [at2(0, .06, -.7), at2(0, .12, 0), at2(0, .02, .75)], () => 1);
      m.tube([at2(0, .06, .5), at2(0, .06, 1.1 * long), at2(0, -.2, 1.75 * long), at2(0, -.52, 1.95 * long)], [[0, .42 * s, .4 * s], [.4, .28 * s, .3 * s], [.8, .13 * s, .16 * s], [1, .01 * s]], {sides: 12, steps: 12, paint: bone, coat: COAT.horn, rig, shape: (_, a) => 1 + .25 * Math.max(0, Math.cos(a)) ** 6});
      const hinge: V = at2(0, -.2, .1);
      m.tube([at2(0, -.18, .4), at2(0, -.3, 1.0 * long), at2(0, -.34, 1.5 * long)], [[0, .3 * s, .14 * s], [.6, .18 * s, .1 * s], [1, .01 * s]], {sides: 9, steps: 6, paint: bone, coat: COAT.horn, rig: {kind: RIG.jaw, at: hinge, power: 1, weight: () => 1}});
      this.eyes(at, s, .6, .28, .3);
    } else if (kind === 3) {
      m.tube([at2(-1.35, .16, .25), at2(-.5, .1, .5), at2(.5, .1, .5), at2(1.35, .16, .25)], [[0, .06 * s], [.1, .3 * s, .26 * s], [.34, .34 * s, .3 * s], [.5, .5 * s, .44 * s], [.66, .34 * s, .3 * s], [.9, .3 * s, .26 * s], [1, .06 * s]], {sides: 14, steps: 20, up: [0, 1, 0], paint: skin, hollow: (_, a) => .56 + .44 * back(a), rig});
      skull([[0, .2], [.25, .66, .62], [.6, .6, .56], [.86, .42, .36], [1, .04]], [at2(0, .06, -.7), at2(0, .06, .1), at2(0, -.12, 1.15 * long)], () => 1);
      this.jaw(at, s * .86, 1.05 * long, .9, 4);
      for (const e of [-1, 1]) {
        m.ball(at2(e * 1.3, .22, .34), [.16 * s, .17 * s, .17 * s], {sides: 8, steps: 6, paint: this.dark, coat: COAT.flesh, rig});
        m.ball(at2(e * 1.36, .25, .44), [.09 * s, .09 * s, .09 * s], {sides: 6, steps: 4, paint: this.eye, coat: COAT.flesh, glow: 1, rig});
      }
    } else if (kind === 4) {
      skull([[0, .24], [.25, .84, .7], [.55, .88, .72], [.85, .6, .5], [1, .04]], [at2(0, .02, -.7), at2(0, .08, 0), at2(0, -.05, .95)], (t, a) => 1 + .1 * bump(t, .5, .2) * Math.cos(a * 4));
      for (const e of [-1, 1]) {
        m.spike(at2(e * .42, -.14, .7), at2(e * .12, -.3, 1.75 * long), .15 * s, {paint: bone, bend: [e * .46 * s, -.02 * s, -.12 * s], rig: {kind: RIG.jaw, at: at2(e * .4, -.1, .6), power: .7, weight: () => 1}});
        m.spike(at2(e * .3, -.3, .6), at2(e * .08, -.62, 1.15), .09 * s, {paint: bone, bend: [e * .26 * s, -.1 * s, 0], rig: {kind: RIG.jaw, at: at2(e * .3, -.2, .5), power: 1.2, weight: () => 1}});
        m.spike(at2(e * .3, .5, .4), at2(e * .75, 1.5, 1.2), .035 * s, {paint: skin, bend: [e * .1 * s, .35 * s, 0], coat: COAT.skin, rig, sides: 4});
      }
      this.eyes(at, s, .64, .3, .5);
    } else if (kind === 5) {
      skull([[0, .16], [.1, .52, .5], [.35, .68, .66], [.68, .72, .68], [.9, .5, .46], [1, .03]], [at2(0, .5, -1.35), at2(0, .44, -.5), at2(0, .24, .35), at2(0, -.1, 1.1 * long)], (t, a) => 1 + .04 * Math.cos(a * 10) * bump(t, .5, .3), 20);
      this.jaw([0, y + .08 * s, z], s * .82, 1.25 * long, .82, 5);
      // No eyes: pits that taste the warmth of the air.
      for (let i = 0; i < 4; i++) for (const e of [-1, 1]) m.ball(at2(e * (.6 - .035 * i), -.02 + .02 * i, .02 + .24 * i), [.05 * s, .055 * s, .07 * s], {sides: 6, steps: 4, paint: this.eye, coat: COAT.flesh, glow: .8, rig});
    } else {
      skull([[0, .2], [.25, .72, .74], [.6, .62, .62], [.9, .36, .34], [1, .2]], [at2(0, .06, -.7), at2(0, .1, 0), at2(0, -.05, .8)], () => 1);
      m.tube([at2(0, -.02, .62), at2(0, -.12, 1.25 * long), at2(0, -.75, 1.6 * long), at2(0, -1.35, 1.38 * long)], [[0, .34 * s], [.35, .22 * s], [.8, .13 * s], [1, .15 * s]], {sides: 11, steps: 18, paint: skin, shape: t => 1 + .05 * Math.sin(t * 90), rig});
      for (const e of [-1, 1]) m.spike(at2(e * .36, -.24, .5), at2(e * .6, -.52, 1.3), .08 * s, {paint: bone, bend: [e * .1 * s, -.16 * s, 0], rig});
      this.eyes(at, s, .58, .3, .3, .4);
    }
    if (kind === 7) for (let i = 0; i < 9; i++) {
      const a = (i / 8 - .5) * 3.5;
      m.leaf(at2(Math.sin(a) * .5, .1 + Math.cos(a) * .45, -.35), [Math.sin(a), Math.cos(a) * .9, .62], [0, 0, -1], 1.15 * s, .27 * s, {paint: (t: number) => crest.clone().lerp(skin, .7 - .7 * t), coat: COAT.crest, rig, fall: .1, rows: 4, both: true, ao: .7});
    }
    if (this.l.ornament === 1) {
      const way = Math.floor(this.g('horn', 0, 4));
      for (const e of [-1, 1]) for (let i = 0; i <= way % 2; i++)
        m.spike(at2(e * .42, .52, -.1 - .3 * i), [at2(e * .95, 1.7, -.7), at2(e * 1.5, .95, .55), at2(e * .55, 1.95, .4), at2(e * 1.15, .1, .9)][way].map((v, k) => v + (k === 1 ? -.24 * i * s : 0)) as V, .17 * s * (1 - .3 * i),
          {paint: bone, bend: [e * .42 * s, .32 * s, .28 * s], rig, sides: 8});
    }
  }

  leg(side: number, x: number, hipY: number, z: number, phase: number, o: {style: 'cat' | 'hind' | 'column' | 'insect' | 'stilt'; r: number; out?: number; reach?: number; stride?: number}) {
    const {m, skin, bone} = this, s = side, h = hipY, r = o.r, out = o.out ?? .08, w = (t: number): V => [s * (x + out * t), 0, 0], reach = o.reach ?? 0;
    const at: V = [s * x, h, z], rig: Rig = {kind: RIG.leg, at, phase, power: o.stride ?? .5}, foot: Rig = {...rig, weight: () => 1};
    let sole: V, path: V[], rows: Profile;
    if (o.style === 'insect') {
      sole = [s * (x + out), .03, z + reach]; path = [at, [s * (x + out * .42), h * 1.5 + .12, z + reach * .4], [s * (x + out * .82), h * .72, z + reach * .8], sole];
      rows = [[0, r * .9], [.14, r * 1.1], [.36, r * .62], [.42, r * .84], [.7, r * .5], [1, r * .07]];
    } else {
      const bend = o.style === 'hind' ? 1 : o.style === 'cat' ? -.55 : o.style === 'stilt' ? .5 : .12, k = o.style === 'column' ? .25 : 1;
      sole = [w(1)[0], .07 + r * .2, z + reach];
      path = [at, [w(.6)[0], h * .58, z - .17 * h * bend * k + reach * .4], [w(.9)[0], h * .27, z + .17 * h * bend * k + reach * .8], [w(1)[0], h * .1 + .02, z + .03 * h * bend + reach], sole];
      rows = o.style === 'column' ? [[0, r * .8], [.2, r * 1.15], [.5, r * .84], [.8, r * .74], [1, r * .95]]
        : o.style === 'stilt' ? [[0, r * .7], [.14, r], [.4, r * .4], [.47, r * .5], [.8, r * .27], [1, r * .34]]
          : [[0, r * .66, r * .8], [.17, r, r * 1.28], [.42, r * .56, r * .66], [.55, r * .5, r * .6], [.8, r * .33, r * .38], [1, r * .4]];
    }
    m.tube(path, rows, {sides: 11, steps: 16, up: [0, 0, -1], paint: skin, hollow: t => .84 - .22 * t, rig});
    if (o.style === 'insect') { m.spike([path[1][0], path[1][1] - .02, path[1][2]], [path[1][0] + s * .1, path[1][1] + .16, path[1][2]], r * .4, {paint: bone, rig: {...rig, weight: () => .4}}); return; }
    m.ball([sole[0], sole[1] * .8, sole[2] - r * .5], [r * .62, sole[1] * .82, r * 1.05], {sides: 9, steps: 6, paint: skin, hollow: () => .66, rig: foot});
    const toes = o.style === 'column' ? 4 : 3;
    for (let i = 0; i < toes; i++) {
      const a = (i / (toes - 1) - .5) * (o.style === 'column' ? 2 : 1.25), dx = Math.sin(a), dz = -Math.cos(a), len = o.style === 'column' ? .7 : 1.75;
      m.tube([[sole[0] + dx * r * .3, sole[1] * .7, sole[2] - r * .5 + dz * r * .4], [sole[0] + dx * r * len * .75, sole[1] * .72, sole[2] - r * .5 + dz * r * len * .75], [sole[0] + dx * r * len, .03, sole[2] - r * .5 + dz * r * len]], [[0, r * .28], [.6, r * .2], [1, r * .12]], {sides: 6, steps: 4, paint: skin, hollow: () => .66, rig: foot});
      m.spike([sole[0] + dx * r * len * .94, .05, sole[2] - r * .5 + dz * r * len * .94], [sole[0] + dx * r * (len + .75), .005, sole[2] - r * .5 + dz * r * (len + .75)], r * .15, {paint: bone, bend: [0, r * .16, 0], rig: foot});
    }
  }

  tail(f: Frame) {
    const {m, skin, bone, crest} = this, n = f.tail * [1, .82, .9, .4][this.l.tail] * this.g('tail', .85, 1.2), y = f.hip - .06 * f.L, z = f.L * .8, w = f.W, rig: Rig = {kind: RIG.tail, power: .5 * n, weight: t => t}, tip: Rig = {...rig, weight: () => 1};
    const low = y - Math.min(.45, n * .26), end: V = [0, low + .16 * n, z + n];
    m.tube([[0, y + .02, z - .1], [0, y - .02, z + .25 * n], [0, low, z + .66 * n], end], [[0, w * .62, f.H * .62], [.25, w * .36, f.H * .4], [.6, w * .19, f.H * .2], [1, .025, .025]],
      {sides: 12, steps: 20, paint: skin, shape: (t, a) => 1 + .12 * Math.max(0, Math.cos(a)) ** 10 * (1 + .5 * Math.sin(t * 60)), hollow: (_, a) => .56 + .44 * back(a), rig});
    if (this.l.tail === 1) {
      m.ball([0, end[1], end[2]], [.13, .12, .19], {sides: 10, steps: 7, paint: bone, coat: COAT.horn, rig: tip, shape: d => 1 + .12 * Math.cos(d.x * 9) * Math.cos(d.z * 8)});
      for (let i = 0; i < 6; i++) { const a = i * 1.047; m.spike([Math.sin(a) * .1, end[1] + Math.cos(a) * .1, end[2]], [Math.sin(a) * .3, end[1] + Math.cos(a) * .3, end[2] + .06], .045, {paint: bone, rig: tip}); }
    }
    if (this.l.tail === 2) for (let i = 0; i < 7; i++) {
      const a = (i / 6 - .5) * 1.9;
      m.leaf([0, end[1], end[2] - .06], [Math.sin(a), .22, Math.cos(a)], [0, 1, 0], .5, .085, {paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.crest, rig: tip, fall: -.1, rows: 4, both: true, ao: .75});
    }
  }
  ornament(f: Frame) {
    const {m, skin, bone, crest} = this, {L, W, H, hip} = f, read = radii(f.rows), tall = (z: number) => read((1 - z / L) / 2)[1] * H, top = (z: number) => hip + f.arch * L * (1 - (z / L) ** 2) + tall(z), kind = this.l.ornament;
    const many = Math.round(this.g('many', 7, 13)), row = (i: number) => (i / (many - 1) - .5) * 1.56 * L;
    if (kind === 0) for (let i = 0; i < many; i++) {
      const z = row(i), k = 1 - .72 * Math.abs(i / (many - 1) - .45) ** 1.3 * 1.6;
      m.tube([[0, top(z) - .1, z], [0, top(z) + .2 * k, z + .05], [0, top(z) + .44 * k, z + .17 * k]], [[0, .035, .13 * k], [.5, .024, .1 * k], [1, .005, .012]], {sides: 8, steps: 6, up: [0, 0, -1], paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.crest, hollow: t => .5 + .5 * t});
    }
    if (kind === 2) for (let i = 0; i < 40; i++) {
      const a = ((i * .618) % 1 - .5) * 2.1, z = (((i * .377) % 1) - .5) * 1.7 * L, k = .7 + .6 * ((i * .73) % 1), taper = 1 - .4 * Math.abs(z / L) ** 2, y = top(z) - tall(z) * (1 - Math.cos(a));
      m.spike([Math.sin(a) * W * .82 * taper, y - .06, z], [Math.sin(a) * (W + .24 * k), y + .2 * k * Math.cos(a) + .06, z + .32 * k], .022, {paint: i % 3 ? bone : this.dark, bend: [0, .05, 0], sides: 4});
    }
    if (kind === 3) for (let i = 0; i < many; i++) for (const e of [-1, 1]) {
      const z = row(i), k = 1 - .9 * Math.abs(i / (many - 1) - .5);
      m.tube([[e * .1, top(z) - .09, z], [e * .15, top(z) + .11 * k, z + .02], [e * .19, top(z) + .29 * k, z + .1]], [[0, .03, .11 * k], [.45, .035, .15 * k], [1, .008, .02]], {sides: 8, steps: 5, up: [0, 0, -1], paint: bone, coat: COAT.shell, hollow: t => .45 + .55 * t});
    }
    if (kind === 4) for (let i = 0; i < 13; i++) {
      const a = (i / 12 - .5) * 4.2, at: V = [Math.sin(a) * W * .5, hip + H * .2 + Math.cos(a) * H * .55, -L * .92];
      m.leaf(at, [Math.sin(a), Math.cos(a), .85], [0, 0, -1], .5, .1, {paint: (t: number) => skin.clone().lerp(crest, t ** .7), coat: COAT.crest, rig: {kind: RIG.head, weight: () => .35}, fall: .2, rows: 4, both: true, ao: .6});
    }
    if (kind === 6) for (const e of [-1, 1]) for (let i = 0; i < 5; i++) {
      const z = (i / 4 - .5) * 1.25 * L;
      m.leaf([e * W * .8, hip + H * .1, z], [e, .12, .3], [0, 1, 0], .46 - .05 * Math.abs(i - 2), .2, {paint: (t: number) => skin.clone().lerp(crest, t), coat: COAT.crest, rig: {kind: RIG.sway, phase: i, power: .5}, fall: .9, rows: 5, both: true, ao: .55, wave: .12});
    }
    if (kind === 7) for (let i = 0; i < 22; i++) {
      const a = ((i * .618) % 1 - .5) * 2.6, z = (((i * .377) % 1) - .5) * 1.55 * L, taper = 1 - .4 * Math.abs(z / L) ** 2, r = .05 + .06 * ((i * .73) % 1);
      m.ball([Math.sin(a) * W * .94 * taper, top(z) - tall(z) * (1 - Math.cos(a)) - .02, z], [r, r * .75, r * 1.15], {sides: 8, steps: 5, paint: i % 4 ? skin : mixed(this.l.hues[0], this.l.hues[2], .5)});
    }
  }
}

function legs(s: Sculptor, f: Frame, plan: string) {
  const {L, W, hip} = f, y = hip - .05;
  const each = (list: readonly {z: number; o: Parameters<Sculptor['leg']>[5]; x?: number; phase: number}[]) => {
    for (const {z, o, x, phase} of list) for (const e of [-1, 1]) s.leg(e, x ?? W * .7, y, z, phase + (e > 0 ? Math.PI : 0), o);
  };
  const r = s.g('limb', .88, 1.15);
  if (plan === 'rodeur' || plan === 'bossu') each([-1, 0, 1].map(i => ({z: i * .6 * L, phase: i * Math.PI, o: {style: i > 0 ? 'hind' as const : 'cat' as const, r: (plan === 'bossu' ? .17 : .15) * r, out: .1}})));
  if (plan === 'griffeur') each([{z: -.62 * L, phase: 0, o: {style: 'cat', r: .165 * r, out: .06}}, {z: .64 * L, phase: Math.PI, o: {style: 'hind', r: .19 * r, out: .08}}]);
  if (plan === 'galopeur') each([{z: -.62 * L, phase: 0, o: {style: 'stilt', r: .13 * r, out: .02}}, {z: .64 * L, phase: Math.PI * .85, o: {style: 'hind', r: .15 * r, out: .03}}]);
  if (plan === 'colosse') each([{z: -.6 * L, phase: 0, o: {style: 'column', r: .23 * r, out: .03, stride: .3}}, {z: .6 * L, phase: Math.PI, o: {style: 'column', r: .25 * r, out: .03, stride: .3}}]);
  if (plan === 'carapace') each([-1, 0, 1].map(i => ({z: i * .56 * L, x: W * .82, phase: i * Math.PI, o: {style: 'column' as const, r: .13 * r, out: .12, stride: .45}})));
  if (plan === 'trotteur') each([{z: -.55 * L, phase: 0, o: {style: 'cat', r: .15 * r, out: .06}}, {z: .55 * L, phase: Math.PI, o: {style: 'hind', r: .17 * r, out: .06}}]);
  if (plan === 'dresse' || plan === 'bondisseur') {
    const hop = plan === 'bondisseur';
    for (const e of [-1, 1]) {
      s.leg(e, W * .7, hip + .02, L * (hop ? .4 : .3), hop ? 0 : e > 0 ? Math.PI : 0, {style: 'hind', r: (hop ? .2 : .23) * r, out: .07, reach: hop ? -.1 : -L * .16, stride: hop ? .75 : .55});
      // Short arms, held against the chest.
      const at: V = [e * W * .62, hip - .04, -L * .72], rig: Rig = {kind: RIG.arm, at, phase: e > 0 ? 0 : Math.PI, power: .35}, end: V = [e * W * .5, hip - .42, -L * .72 - .36];
      s.m.tube([at, [e * (W * .72 + .05), hip - .34, -L * .72 + .02], end], [[0, .085], [.3, .09], [.6, .055], [1, .04]], {sides: 9, steps: 10, paint: s.skin, rig});
      for (let i = -1; i < 2; i++) s.m.spike([end[0] + i * .035, end[1], end[2]], [end[0] + i * .07, end[1] - .1, end[2] - .15], .022, {paint: s.bone, bend: [0, .02, -.03], rig: {...rig, weight: () => 1}});
    }
  }
  if (plan === 'echassier') for (let i = 0; i < 3; i++) {
    const side = i === 2 ? 0 : i ? 1 : -1;
    if (side) s.leg(side, W * .62, y, -.18 * L, side > 0 ? Math.PI : 0, {style: 'stilt', r: .14 * r, out: .2, reach: -.12, stride: .34});
    else s.leg(1, 0, y, .62 * L, Math.PI / 2, {style: 'stilt', r: .15 * r, out: 0, reach: .3, stride: .34});
  }
}

function serpent(s: Sculptor) {
  const {m, skin} = s, wave: Rig = {kind: RIG.wave, power: .28}, y = .36, f: Frame = {L: .5, W: .33, H: .34, hip: .62, rows: lean, arch: 0, neck: {length: .44, rise: .32, width: .22}, skull: .29, tail: 0};
  m.tube([[0, .66, -.62], [0, .56, -.3], [0, y, .25], [0, y - .06, 1], [0, .24, 1.8], [0, .12, 2.55], [0, .1, 3]], [[0, .2, .22], [.12, .33, .36], [.3, .34, .32], [.55, .27, .27], [.8, .15, .15], [1, .02]],
    {sides: 20, steps: 40, paint: skin, shape: (t, a) => 1 + .07 * Math.max(0, Math.cos(a)) ** 12 - .012 * Math.sin(t * 150) * flank(a), hollow: (_, a) => .5 + .5 * back(a), rig: wave});
  const head = s.neck(f);
  s.head(head, f.skull);
  for (const e of [-1, 1]) {
    const at: V = [e * .26, .6, -.4], rig: Rig = {kind: RIG.leg, at, phase: e > 0 ? Math.PI : 0, power: .5}, end: V = [e * .52, .07, -.72];
    m.tube([at, [e * .52, .74, -.38], [e * .6, .36, -.6], end], [[0, .12], [.25, .13], [.55, .075], [.85, .06], [1, .07]], {sides: 10, steps: 14, paint: skin, rig});
    for (let i = -1; i < 2; i++) m.spike([end[0] + i * .05, .08, end[2]], [end[0] + i * .1, .01, end[2] - .28], .034, {paint: s.bone, bend: [0, .06, 0], rig: {...rig, weight: () => 1}});
  }
  // Crest, plates or quills follow the wave of the body.
  const kind = s.l.ornament, n = 22;
  if (kind !== 5 && kind !== 1) for (let i = 0; i < n; i++) {
    const t = i / (n - 1), z = -.35 + 2.9 * t, k = Math.sin(Math.PI * (.12 + .8 * t)), top = [.92, .7, .62, .5, .34, .2][Math.min(5, Math.floor(t * 5.99))] * .5 + .5 * [.7, .62, .5, .34, .2, .14][Math.min(5, Math.floor(t * 5.99))];
    const rig: Rig = {...wave, weight: () => .1 + .88 * t}, long = kind === 2 ? .34 : kind === 0 ? .3 : .15;
    if (kind === 2 || kind === 7) for (const e of [-1, 0, 1]) m.spike([e * .12 * k, top - .07, z], [e * .3 * k, top + long * k, z + .2], kind === 2 ? .022 : .06, {paint: s.bone, rig});
    else if (kind === 4 || kind === 6) for (const e of [-1, 1]) m.leaf([e * .22 * k, top - .12, z], [e, .25, .5], [0, 1, 0], .34 * k, .1, {paint: (q: number) => skin.clone().lerp(s.crest, q), coat: COAT.crest, rig, both: true, rows: 3, ao: .6});
    else m.tube([[0, top - .08, z], [0, top + long * .6 * k, z + .04], [0, top + long * k, z + .12]], [[0, .03, .1 * k], [.5, .02, .08 * k], [1, .005]], {sides: 7, steps: 4, up: [0, 0, -1], paint: (q: number) => skin.clone().lerp(s.crest, q), coat: COAT.crest, rig, hollow: q => .5 + .5 * q});
  }
}
function spider(s: Sculptor) {
  const {m, skin, crest, bone} = s, f: Frame = {L: .5, W: .4, H: .3, hip: .82, rows: stout, arch: .04, neck: {length: .16, rise: 0, width: .24}, skull: .27, tail: 0};
  s.trunk(f);
  const big = s.g('abdomen', .8, 1.16), raise = s.g('raise', -.05, .3), lobes = Math.floor(s.g('lobes', 0, 4));
  m.ball([0, .92 + raise, .95 * big], [.5 * big, .44 * big, .68 * big], {sides: 22, steps: 16, paint: skin, shape: d => 1 + .05 * Math.sin(d.z * 12) * Math.max(0, d.y) + (lobes ? .06 * Math.cos(Math.atan2(d.x, d.y) * (3 + lobes)) * (1 - Math.abs(d.z)) : 0), hollow: t => 1 - .5 * t});
  s.head(s.neck(f), f.skull);
  for (let i = 0; i < 4; i++) for (const e of [-1, 1])
    s.leg(e, f.W * .72, .8, (-.34 + .23 * i) * 1.1, i * Math.PI + (e > 0 ? Math.PI : 0) + i * .3, {style: 'insect', r: .075 * s.g('limb', .85, 1.3), out: .95 + .12 * (i % 3 === 0 ? 0 : 1), reach: [-.72, -.24, .3, .82][i], stride: .3});
  const kind = s.l.ornament;
  if (kind === 5) return;
  for (let i = 0; i < 16; i++) {
    const a = ((i * .618) % 1 - .5) * 2.2, u = ((i * .377) % 1 - .5) * 1.5, r = Math.sqrt(Math.max(.05, 1 - u * u)), at: V = [Math.sin(a) * .5 * big * r, .92 + raise + Math.cos(a) * .44 * big * r, (.95 + .68 * u) * big];
    const out: V = [at[0] * 1.5, at[1] + .24, at[2] + .1];
    if (kind === 7 || kind === 3) m.ball(at, [.09, .06, .11], {sides: 7, steps: 4, paint: kind === 3 ? bone : crest, coat: kind === 3 ? COAT.shell : COAT.flesh, glow: kind === 7 ? .3 : 0});
    else m.spike(at, out, kind === 1 ? .06 : .03, {paint: kind === 0 || kind > 3 ? crest : bone, coat: kind === 0 || kind > 3 ? COAT.crest : COAT.horn, bend: [0, .05, 0]});
  }
}
function shell(s: Sculptor, f: Frame) {
  const {m} = s, rows = Math.round(s.g('rings', 5, 9)), tall = s.g('dome', .5, .78), keel = s.g('keel', 0, .3), tone = mixed(s.l.hues[1], '#8a7a5c', .35);
  m.ball([0, f.hip + .02, .04], [f.W * 1.22, tall, f.L * 1.12], {sides: 30, steps: 20, paint: (t: number) => tone.clone().lerp(s.skin, .5 * bump((t * rows * 2) % 1, .5, .2)), coat: COAT.shell,
    shape: d => (d.y < -.12 ? .55 + .45 * Math.max(0, 1 + (d.y + .12) * 1.4) : 1) + keel * .3 * Math.max(0, 1 - Math.abs(d.x) * 5) * Math.max(0, d.y) + .035 * Math.cos(d.z * rows * 3.1) * Math.max(0, d.y) + .025 * Math.cos(Math.atan2(d.x, d.y + .3) * 8),
    hollow: t => t > .56 ? .35 : 1 - .3 * t});
}
/** Membrane between a long arm and the body: two or four wings that beat. */
function flyer(s: Sculptor) {
  const {m, skin, crest} = s, f: Frame = {L: .5, W: .17, H: .19, hip: 0, rows: lean, arch: .04, neck: {length: .34, rise: .06, width: .1}, skull: .16, tail: .9}, pairs = s.l.eyes > 2 ? 2 : 1, span = s.g('span', 1.25, 1.95), chord = s.g('chord', .34, .56), hooked = s.g('hook') > .5;
  s.trunk(f); s.head(s.neck(f), f.skull); s.tail(f);
  for (let k = 0; k < pairs; k++) for (const e of [-1, 1]) {
    const z = -.24 + .5 * k, size = 1 - .26 * k, at: V = [e * .12, .06, z], rig: Rig = {kind: RIG.wing, at, power: e}, tip: V = [e * span * size, .1, z + (hooked ? .5 : .16)];
    m.tube([at, [e * span * .42 * size, .16, z - .2], tip], [[0, .055], [.45, .034], [1, .008]], {sides: 7, steps: 10, paint: skin, rig});
    const ribs = 5;
    for (let i = 0; i < ribs; i++) {
      const a = i / ribs, b = (i + 1) / ribs, x = (t: number) => e * span * size * t, zz = (t: number) => z - .8 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * .24 + (hooked ? .5 : .16) * t * t, deep = (t: number) => chord * size * (1 - .75 * t) * (1 + .12 * (t > .05 ? 1 : 0));
      // One panel of skin per finger, hollowed at its free edge.
      m.leaf([x((a + b) / 2), .1 - .02 * a, zz((a + b) / 2)], [e * .16, -.02, 1], [0, 1, 0], deep((a + b) / 2) * 1.5, span * size / ribs * .56, {paint: (t: number) => skin.clone().lerp(crest, .2 + .6 * t), coat: COAT.crest, rig: {...rig, weight: () => (a + b) / 2}, wide: t => 1 - .16 * t - .6 * Math.max(0, t - .8) * 5 * .4, fall: 0, fold: .1, rows: 4, both: true, ao: .62});
      m.spike([x(b), .11, zz(b)], [x(b) + e * .1, .07, zz(b) + deep(b) * 1.5], .014, {paint: skin, coat: COAT.skin, rig: {...rig, weight: () => b}, sides: 4});
    }
  }
  if (s.l.ornament === 0 || s.l.ornament === 4) for (let i = 0; i < 5; i++) m.spike([0, .18, -.3 + .14 * i], [0, .36 - .03 * i, -.2 + .15 * i], .03, {paint: crest, coat: COAT.crest});
}
/** Bell of clear flesh, frilled, trailing filaments. It rides the air like a swell. */
function floater(s: Sculptor) {
  const {m, skin, crest} = s, wide = s.g('bell', .46, .78), tall = s.g('height', .36, .8), folds = 6 + Math.floor(s.g('folds', 0, 7)), bell = mixed(s.l.hues[0], s.l.hues[2], .35);
  const rows: [number, number][] = [[.02, tall], [.34, .95 * tall], [.66, .76 * tall], [.9, .42 * tall], [1, .1 * tall], [.96, -.06 * tall], [.8, -.02], [.55, .24 * tall], [.2, .5 * tall], [.02, .55 * tall]].map(([r, y]) => [r * wide, y]);
  m.turned([0, 0, 0], [...rows].reverse() as [number, number][], {sides: 28, paint: (t: number) => bell.clone().lerp(skin, t > .5 ? .3 : 0), coat: COAT.flesh, glow: t => .1 + .16 * bump(t, .55, .12), shape: (t, a) => 1 + .07 * Math.cos(a * folds) * bump(t, .5, .28), hollow: t => .6 + .4 * t});
  m.ball([0, .28 * tall, 0], [.2 * wide, .26 * tall, .2 * wide], {sides: 10, steps: 7, paint: s.eye, coat: COAT.flesh, glow: .9});
  for (let i = 0; i < folds; i++) {
    const a = i / folds * 2 * Math.PI, r = .9 * wide, long = (.9 + .7 * ((i * .618) % 1)) * s.g('trail', .8, 1.7), rig: Rig = {kind: RIG.sway, phase: a * 2, power: 1.5};
    m.tube([[Math.sin(a) * r, -.02, Math.cos(a) * r], [Math.sin(a) * r * .9, -long * .4, Math.cos(a) * r * .9], [Math.sin(a) * r * .7, -long, Math.cos(a) * r * .7]], [[0, .022], [1, .004]], {sides: 5, steps: 9, paint: (t: number) => bell.clone().lerp(crest, t), coat: COAT.flesh, glow: t => .5 * t, rig});
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + .4;
    m.leaf([Math.sin(a) * .1, .1, Math.cos(a) * .1], [Math.sin(a) * .4, -1, Math.cos(a) * .4], [Math.sin(a), .3, Math.cos(a)], 1.05 * s.g('trail', .8, 1.7), .13, {paint: crest, coat: COAT.crest, rig: {kind: RIG.sway, phase: i, power: 1.1}, fall: .3, rows: 9, wave: .5, both: true, ao: .7});
  }
}

/** The whole body of a lineage. `detail` 1 near the eye, less further away. */
export function beastBody(l: Beast, detail = 1) {
  const s = new Sculptor(l, detail), f = frames[l.plan];
  if (l.plan === 'ondoyant') serpent(s);
  else if (l.plan === 'octopode') spider(s);
  else if (l.plan === 'voilier') flyer(s);
  else if (l.plan === 'flotteur') floater(s);
  else {
    s.trunk(f); legs(s, f, l.plan); s.tail(f);
    if (l.plan === 'carapace') shell(s, f); else s.ornament(f);
    s.head(s.neck(f), f.skull);
  }
  return s.m.done();
}
export type BeastBuild = {hip: number; long: number; wide: number; tall: number};
/** Measures of the trunk, for the mark of the weak side and the room that a body needs. */
export function beastBuild(l: Beast): BeastBuild {
  const f = beastFrame(l);
  return f && l.plan !== 'voilier' ? {hip: f.hip, long: f.L, wide: f.W, tall: f.H} : l.plan === 'octopode' ? {hip: .86, long: .8, wide: .5, tall: .4} : {hip: .55, long: .7, wide: .36, tall: .36};
}
