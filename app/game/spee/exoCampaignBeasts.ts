import * as T from 'three';
import data from './data/exoCampaignBeasts.json';
import {COAT, RIG, back, bump, flank, radii, type Profile, type Rig, type V} from './exoMorph';
import {Sculptor, beastFrame, mixed, type Frame} from './exoBeasts';
import type {Beast} from './exoLineages';

/** The ten beasts of the first part of the game, modelled after their own sheets (public/game/sprites/v7/enemies/fauna).
 * Metres, feet at 0, facing -z, like every beast of the catalogue. */
export type CampaignBeast = keyof typeof data.beasts;
const BONE = new T.Color('#cdb48c'), FLESH = new T.Color('#7d1a1c'), GUM = new T.Color('#5a1512'), TOOTH = new T.Color('#e6d8b4');
const LAVA = new T.Color('#ff4a0c');
const HEAD: Rig = {kind: RIG.head, weight: () => 1};
const mix3 = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BOTH = [-1, 1] as const;

class Kin extends Sculptor {
  /** Place and scale of the skull. */
  private o: V = [0, 0, 0];
  private k = 1;
  readonly f: Frame;
  constructor(l: Beast, detail: number) { super(l, detail); this.f = beastFrame(l)!; }

  at(x: number, y: number, z: number): V { return [x * this.k, this.o[1] + y * this.k, this.o[2] - z * this.k]; }
  /** Height of the back above a place along the trunk. */
  ridge(z: number) { const {L, H, hip, arch, rows} = this.f; return hip + arch * L * (1 - (z / L) ** 2) + radii(rows)((1 - z / L) / 2)[1] * H; }
  span(z: number) { const {L, W, rows} = this.f; return radii(rows)((1 - z / L) / 2)[0] * W; }

  /** Thick neck from the shoulders to the skull. */
  nape(to: V, width: number, k: number, paint: T.Color = this.skin) {
    const {L, W, H, hip} = this.f, from: V = [0, hip + H * .12, -L * .42];
    this.m.nape = [hip + H * .15, -L * .8];
    this.m.tube([from, mix3(from, [to[0], to[1] - .05, to[2]], .55), [0, to[1] - .02, to[2] + width * .3], [0, to[1], to[2] - .04]],
      [[0, W * .74, H * .72], [.45, width * 1.12, width * 1.2], [.78, width * .92, width], [1, width * .6, width * .62]],
      {sides: 18, steps: 16, paint, hollow: (_, a) => .56 + .44 * back(a), shape: (t, a) => 1 + .03 * Math.sin(t * 46) * flank(a), rig: {kind: RIG.head, weight: t => t ** 1.3}});
    this.o = to; this.k = k;
  }
  /** The skull of a body without a neck. */
  rest(to: V, k: number) { this.o = to; this.k = k; }
  skull(rows: Profile, path: readonly V[], o: {paint?: T.Color | ((t: number, a: number) => T.Color); coat?: number; shape?: (t: number, a: number) => number; sides?: number; steps?: number} = {}) {
    this.m.tube(path.map(p => this.at(...p)), rows.map(([t, w, h]) => [t, w * this.k, (h ?? w) * this.k]),
      {sides: o.sides ?? 20, steps: o.steps ?? 24, paint: o.paint ?? this.skin, coat: o.coat, shape: o.shape, hollow: (t, a) => (.58 + .42 * back(a)) * (1 - .22 * bump(t, .52, .07) * flank(a) ** 3), rig: HEAD});
  }
  /** Lower jaw, its gum and its teeth, ajar by `open`. */
  maw(o: {long: number; wide: number; open: number; teeth: number; size: number; paint?: T.Color; coat?: number; from?: number}) {
    const {long, wide, open} = o, z0 = o.from ?? 0, rig: Rig = {kind: RIG.jaw, at: this.at(0, -.25, z0), power: 1, weight: () => 1}, y = (u: number) => -.34 - open * u;
    this.m.tube([this.at(0, -.3, z0 - .22), this.at(0, y(.45) - .06, z0 + .45 * long), this.at(0, y(1) + .02, z0 + long)],
      [[0, .44 * wide * this.k, .3 * this.k], [.4, .5 * wide * this.k, .19 * this.k], [.85, .32 * wide * this.k, .13 * this.k], [1, .06 * this.k]], {sides: 14, steps: 10, paint: o.paint ?? this.skin, coat: o.coat, hollow: (_, a) => .5 + .35 * back(a), rig});
    this.m.tube([this.at(0, -.2, z0), this.at(0, y(.5) + .1, z0 + .5 * long), this.at(0, y(1) + .13, z0 + .9 * long)], [[0, .32 * wide * this.k, .12 * this.k], [.6, .34 * wide * this.k, .05 * this.k], [1, .12 * wide * this.k, .03 * this.k]],
      {sides: 9, steps: 6, paint: GUM, coat: COAT.flesh, rig});
    for (let i = 0; i < o.teeth; i++) for (const e of BOTH) {
      const u = (i + .5) / o.teeth, x = e * wide * (.44 - .2 * u), z = z0 + (.2 + .78 * u) * long, h = o.size * (i === o.teeth - 1 ? 1.7 : i % 2 ? .75 : 1);
      this.m.spike(this.at(x, y(u) + .06, z), this.at(x * .96, y(u) + .1 + h, z + .03), .055 * this.k, {paint: TOOTH, rig, sides: 5});
    }
  }
  /** Upper teeth along the edge of the muzzle, `long` ahead of the hinge. */
  fangs(o: {long: number; wide: number; y: (u: number) => number; count: number; size: number; from?: number}) {
    for (let i = 0; i < o.count; i++) for (const e of BOTH) {
      const u = (i + .5) / o.count, x = e * o.wide * (.46 - .2 * u), z = (o.from ?? 0) + (.2 + .78 * u) * o.long;
      this.m.spike(this.at(x, o.y(u) + .06, z), this.at(x * .97, o.y(u) - o.size * (i % 2 ? .7 : 1), z + .02), .055 * this.k, {paint: TOOTH, rig: HEAD, sides: 5});
    }
  }
  /** A small burning eye under a heavy brow. */
  look(x: number, y: number, z: number, r: number, brow: T.Color = this.skin) {
    const k = this.k;
    for (const e of BOTH) {
      const p = this.at(e * x, y, z);
      this.m.ball(p, [r * .7 * k, r * .8 * k, r * 1.3 * k], {sides: 10, steps: 7, paint: this.dark, coat: COAT.flesh, rig: HEAD});
      this.m.ball([p[0] + e * r * .34 * k, p[1], p[2] - r * .3 * k], [r * .52 * k, r * .5 * k, r * .8 * k], {sides: 8, steps: 5, paint: this.eye, coat: COAT.flesh, glow: 1.3, rig: HEAD});
      this.m.spike(this.at(e * (x + .02), y + r * .75, z - r * 2.2), this.at(e * (x - .04), y + r * .35, z + r * 1.7), r * .62 * k, {paint: brow, bend: [e * r * .3 * k, r * .5 * k, 0], coat: COAT.skin, rig: HEAD});
    }
  }
  /** Trunk of a runner: deep chest, tucked belly, ribs under the hide. `lank` starves it. */
  torso(lank = .5) {
    const {L, W, H, hip, arch, rows} = this.f;
    this.m.tube([[0, hip - .02, L], [0, hip + arch * L, .35 * L], [0, hip + arch * L * .7, -.4 * L], [0, hip + .02, -L]], rows.map(([t, w, h]) => [t, w * W, (h ?? w) * H]), {
      sides: 34, steps: 44, paint: this.skin,
      shape: (t, a) => 1 - (.16 + .2 * lank) * bump(t, .3, .16) * (1 - back(a)) - .13 * lank * bump(t, .36, .14) * flank(a) + .16 * bump(t, .7, .16) * (1 - back(a)) + .1 * Math.max(0, Math.cos(a)) ** 14
        + .035 * lank * Math.sin(t * 74 + a * 1.5) * bump(t, .56, .15) * flank(a) ** 2 + .03 * Math.cos(a * 9 + t * 11) * flank(a),
      hollow: (t, a) => (.5 + .5 * back(a)) * (1 - .2 * lank * (.5 - .5 * Math.sin(t * 74 + a * 1.5)) * bump(t, .56, .15) * flank(a)),
    });
  }
  /** Four clawed legs, the shoulders and the thighs swollen with muscle. */
  prowler(front: number, rear: number, o: {out?: number; style?: 'cat' | 'column'; spur?: T.Color; stance?: number} = {}) {
    const {L, W, hip, H} = this.f, y = hip - .06;
    for (const e of BOTH) for (const [z, r, phase, style] of [[-.62 * L, front, 0, o.style ?? 'cat'], [.64 * L, rear, Math.PI, o.style === 'column' ? 'column' : 'hind']] as const) {
      const x = W * .74, p = phase + (e > 0 ? Math.PI : 0), at: V = [e * x, y, z], rig: Rig = {kind: RIG.leg, at, phase: p, power: .5, weight: () => .22};
      this.leg(e, x, y, z, p, {style, r, out: o.out ?? .07, reach: z < 0 ? -(o.stance ?? .06) : o.stance ?? .06});
      // Shoulder blade or haunch: one long muscle from the back to the knee, in strands.
      const low = hip * (z < 0 ? .56 : .6), lean = z < 0 ? .1 : -.12;
      this.m.tube([[e * x * .5, y + H * .52, z + (z < 0 ? .12 : -.02)], [e * (x + .01), y - H * .02, z], [e * (x + .06), (y + low) / 2, z + lean * .4], [e * (x + .1), low, z + lean]],
        [[0, r * .3, r * .5], [.36, r * .74, r * 1.5], [.68, r * .72, r * 1.06], [1, r * .5, r * .56]], {sides: 26, steps: 16, up: [0, 0, -1], paint: this.skin, rig, shape: (t, a) => 1 + .075 * Math.cos(a * 5 + t * 5) * bump(t, .45, .3) + .02 * Math.cos(a * 13), hollow: (t, a) => .7 + .3 * Math.cos(a * 5 + t * 5) * .5 + .1});
      if (o.spur) this.m.spike([e * (x + .08), hip * .5, z + (z < 0 ? .1 : .06)], [e * (x + .13), hip * .62, z + (z < 0 ? .34 : .28)], .04, {paint: o.spur, bend: [0, -.03, 0], rig: {...rig, weight: () => .5}});
    }
  }
  /** Long whip of a tail; `crown` draws what grows on it at each place. */
  whip(n: number, thick: number, rise: number, crown?: (t: number, at: V, rig: Rig) => void) {
    const {hip, L, H, W} = this.f, y = hip - .02, z = L * .78, low = y - Math.min(.42, n * .24), path: V[] = [[0, y + .02, z - .12], [0, y - .04, z + .25 * n], [0, low, z + .66 * n], [0, low + rise * n, z + n]];
    const rig: Rig = {kind: RIG.tail, power: .5 * n, weight: t => t}, line = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)), false, 'centripetal');
    this.m.tube(path, [[0, W * .62 * thick, H * .62], [.25, W * .38 * thick, H * .38], [.6, W * .2 * thick, H * .2], [1, .018]], {sides: 13, steps: 24, paint: this.skin, shape: (t, a) => 1 + .05 * Math.sin(t * 70) * flank(a), hollow: (_, a) => .56 + .44 * back(a), rig});
    if (crown) for (let i = 1; i < 13; i++) { const t = i / 13, p = line.getPoint(t), h = radii([[0, H * .62], [.25, H * .38], [.6, H * .2], [1, .018]])(t)[0]; crown(t, [0, p.y + h * .8, p.z], {...rig, weight: () => t}); }
    return path[3];
  }
  /** Row of curved thorns from the shoulders to the hips, lying back. */
  thorns(many: number, tall: number, o: {paint: T.Color; r: number; peak?: number; coat?: number; lean?: number; sides?: number; flat?: boolean}) {
    const {L} = this.f;
    for (let i = 0; i < many; i++) {
      const u = i / (many - 1), z = (-.82 + 1.66 * u) * L, k = .34 + .66 * bump(u, o.peak ?? .28, .36), h = tall * k, y = this.ridge(z);
      if (o.flat) this.m.tube([[0, y - .1, z], [0, y + h * .45, z + (o.lean ?? .5) * h * .3], [0, y + h, z + (o.lean ?? .5) * h]], [[0, o.r * .5, o.r * 1.9 * k], [.5, o.r * .3, o.r * 1.1 * k], [1, .004, .006]], {sides: 8, steps: 6, up: [0, 0, -1], paint: o.paint, coat: o.coat ?? COAT.horn});
      else this.m.spike([0, y - .08, z], [0, y + h, z + (o.lean ?? .5) * h], o.r * k + .012, {paint: o.paint, bend: [0, h * .06, -h * .16], coat: o.coat, sides: o.sides ?? 7});
    }
  }
  /** Overlapping plates over the back, `rows` along it and `wide` across it. */
  plates(rows: number, wide: number, o: {paint: (row: number, col: number) => T.Color; r: number; lift: number; reach?: number; coat?: number; peak?: number; ends?: [number, number]}) {
    const {L} = this.f, [a, b] = o.ends ?? [-.86, .84];
    for (let i = 0; i < rows; i++) for (let j = 0; j < wide; j++) {
      if (this.m.detail < .3 && (i + j) % 2) continue; // Far away, one plate stands for two.
      const z = (a + (b - a) * (i + (j % 2) * .5) / rows) * L, c = wide === 1 ? 0 : (j / (wide - 1) - .5) * 2 * (o.reach ?? 1.15), h = this.ridge(z) - this.f.hip, w = this.span(z), k = 1 - .3 * Math.abs(z / L) ** 2 - .16 * Math.abs(c);
      const x = Math.sin(c) * w * 1.02, y = this.f.hip + Math.cos(c) * h * 1.02;
      const mark = this.m.mark;
      this.m.ball([0, 0, 0], [o.r * k, o.r * .34, o.r * 1.24 * k], {sides: 10, steps: 5, paint: o.paint(i, j), coat: o.coat ?? COAT.shell, shape: d => 1 + (o.peak ?? .2) * Math.max(0, d.z) * Math.max(0, d.y + .4) + .06 * Math.cos(Math.atan2(d.x, d.z) * 5)});
      this.m.lay(mark, new T.Matrix4().makeRotationFromEuler(new T.Euler(-o.lift, 0, -c, 'ZXY')).setPosition(x, y, z));
    }
  }
  /** Ribbed throat that shines from within. */
  throat(from: V, to: V, r: number) {
    const dy = to[1] - from[1], dz = to[2] - from[2], n = Math.hypot(dy, dz);
    for (let i = 0; i < 8; i++) { const u = i / 7, c = mix3(from, to, u), k = 1 - .3 * u; this.m.ball([0, c[1] + dz / n * r * .42 * k, c[2] - dy / n * r * .42 * k], [r * .8 * k, r * .74 * k, r * .74 * k], {sides: 14, steps: 9, paint: mixed(this.l.hues[2], '#0d4a4c', i % 2 ? .75 : .3), coat: COAT.flesh, glow: i % 2 ? .05 : .4, rig: {kind: RIG.head, weight: () => (.25 + .6 * u) ** 1.3}}); }
  }
  /** The bone mask of the crested ones: long skull, beak, blade swept back. */
  crested(blade: number, open: number) {
    const {m} = this, k = this.k, y = (u: number) => -.16 - .2 * u;
    this.skull([[0, .2], [.18, .52, .56], [.42, .56, .56], [.62, .36, .38], [.86, .2, .22], [1, .03]], [[0, .05, -.7], [0, .12, 0], [0, 0, .95], [0, -.3, 1.95]], {paint: BONE, coat: COAT.horn, shape: (t, a) => 1 + .16 * bump(t, .42, .1) * back(a) + .07 * Math.sin(t * 40) * flank(a) ** 2 * (1 - t)});
    m.tube([this.at(0, .38, .55), this.at(0, .74, -.35), this.at(0, 1.02, -1.35), this.at(0, 1.02, -.7 - blade)], [[0, .1 * k, .2 * k], [.2, .34 * k, .3 * k], [.55, .24 * k, .2 * k], [.85, .1 * k, .08 * k], [1, .01 * k]], {sides: 12, steps: 18, paint: (t: number) => mixed('#cdb48c', '#8e6f50', t * .8), coat: COAT.horn, rig: HEAD,
      shape: (t, a) => 1 + .3 * Math.max(0, Math.cos(a)) ** 8 * (1 - t)});
    for (const e of BOTH) for (let i = 0; i < 3; i++) m.spike(this.at(e * .42, .12 - .24 * i, -.18 - .06 * i), this.at(e * (.66 - .06 * i), .2 - .34 * i, -.92 + .1 * i), .11 * k, {paint: BONE, bend: [e * .07 * k, .02, 0], rig: HEAD});
    this.maw({long: 1.45, wide: .74, open, teeth: 6, size: .1, paint: mixed('#cdb48c', this.l.hues[0], .35), coat: COAT.horn});
    this.fangs({long: 1.6, wide: .72, y, count: 7, size: .13});
    this.look(.42, .2, .42, .13, BONE);
  }
}

/** Skull of a hunter: broad cranium, cheeks, a heavy brow and a square muzzle. */
function feline(s: Kin, o: {long: number; open: number; sabre: number; tooth: T.Color; ears?: boolean}) {
  const {long} = o, k = s.f.skull, y = (u: number) => -.16 - .1 * u, {m} = s;
  s.skull([[0, .3], [.14, .6, .6], [.36, .72, .66], [.56, .52, .5], [.8, .44, .4], [.94, .4, .34], [1, .1]], [[0, .02, -.62], [0, .16, 0], [0, .12, .6 * long], [0, -.04, 1.42 * long]],
    {sides: 26, steps: 30, shape: (t, a) => 1 - .24 * bump(t, .52, .07) * bump(flank(a), .8, .26) + .13 * bump(t, .8, .1) * flank(a) + .05 * bump(t, .78, .13) * back(a) * Math.cos(t * 150)});
  for (const e of BOTH) {
    m.ball(s.at(e * .5, -.12, .16), [.26 * k, .34 * k, .46 * k], {sides: 14, steps: 10, paint: s.skin, rig: HEAD}); // cheek
    m.tube([s.at(e * .16, .5, .82 * long), s.at(e * .42, .56, .5 * long), s.at(e * .66, .44, .02)], [[0, .06 * k, .08 * k], [.5, .16 * k, .13 * k], [1, .05 * k]], {sides: 12, steps: 9, paint: s.skin, rig: HEAD}); // brow
    m.ball(s.at(e * .24, -.1, 1.26 * long), [.25 * k, .22 * k, .28 * k], {sides: 12, steps: 9, paint: s.skin, rig: HEAD}); // lip
    m.ball(s.at(e * .13, .12, 1.5 * long), [.06 * k, .045 * k, .05 * k], {sides: 7, steps: 4, paint: s.dark, coat: COAT.flesh, rig: HEAD});
    if (o.ears) m.leaf(s.at(e * .5, .52, -.3), [e * .55, .8, .35], [0, .2, -1], .62 * k, .24 * k, {paint: s.skin, coat: COAT.skin, rig: HEAD, fold: .5, fall: .3, rows: 5, both: true});
  }
  if (o.ears) m.ball(s.at(0, .1, 1.42 * long), [.19 * k, .1 * k, .09 * k], {sides: 12, steps: 8, paint: mixed(s.l.hues[0], '#20262b', .72), rig: HEAD});
  else for (const e of BOTH) { // Horned brow, and ridges down the snout.
    m.spike(s.at(e * .4, .5, .42 * long), s.at(e * .62, 1.02, -.5), .17 * k, {paint: new T.Color('#1d1b1a'), bend: [e * .05 * k, .1 * k, 0], rig: HEAD, sides: 9});
    for (let i = 0; i < 3; i++) m.spike(s.at(e * .13, .34 - .07 * i, (.78 + .2 * i) * long), s.at(e * .17, .5 - .08 * i, (.62 + .2 * i) * long), .05 * k, {paint: new T.Color('#1d1b1a'), rig: HEAD});
  }
  s.maw({long: 1.25 * long, wide: .86, open: o.open, teeth: 6, size: .13});
  s.fangs({long: 1.28 * long, wide: .9, y, count: 6, size: .15});
  for (const e of BOTH) m.spike(s.at(e * .3, -.1, 1.2 * long), s.at(e * .33, -.16 - o.sabre, 1.24 * long), .12 * k, {paint: o.tooth, bend: [e * .02, 0, -.13 * o.sabre * k * 2], rig: HEAD, sides: 9});
  s.look(.47, .3, .56 * long, .12);
}

function hellHound(s: Kin) {
  const {f, m} = s, horn = new T.Color('#1d1b1a');
  s.torso(0.9); s.prowler(.19, .19, {spur: horn, stance: .1});
  s.whip(1.55, .8, .3, (t, p, rig) => { if (t < .9) m.spike(p, [0, p[1] + .16 * (1 - t), p[2] + .13], .03 * (1.1 - t), {paint: horn, rig}); });
  s.thorns(13, .5, {paint: horn, r: .06, peak: .2, lean: .55});
  s.nape([0, f.hip + .06, -f.L - .3], .24, f.skull);
  feline(s, {long: 1.08, open: .8, sabre: .8, tooth: TOOTH});
  for (const e of BOTH) for (let i = 0; i < 4; i++) s.m.spike(s.at(e * (.36 + .1 * (i % 2)), .5 - .24 * i, -.2), s.at(e * (.5 + .12 * i), .82 - .34 * i, -1.15 + .12 * i), .09 * f.skull, {paint: horn, bend: [e * .03, .02, 0], rig: HEAD});
  for (let i = 0; i < 3; i++) m.spike([0, f.hip + f.H * (.92 - .1 * i) + .05 * i, -f.L * .86 - .1 * i], [0, f.hip + f.H * 1.6 - .1 * i, -f.L * .72 - .06 * i], .045, {paint: horn, bend: [0, .02, -.05], rig: {kind: RIG.head, weight: () => .35 + .25 * i}});
}
function cryostalker(s: Kin) {
  const {f, m} = s, ice = (t: number) => new T.Color('#3f86c4').lerp(new T.Color('#c8ecff'), t);
  s.torso(0.6); s.prowler(.21, .2, {spur: new T.Color('#a9c9dc'), stance: .1}); s.whip(1.4, .75, .22);
  // Prisms of ice: five faces, clear at the tip.
  const shard = (from: V, to: V, r: number, rig?: Rig) => m.tube([from, to], [[0, r * .8], [.42, r], [1, .004]], {sides: 5, steps: 3, paint: ice, coat: COAT.flesh, glow: .12, rig, hollow: () => 1});
  for (let i = 0; i < 15; i++) for (const e of [0, -1, 1]) {
    const u = i / 14, z = (-.9 + 1.7 * u) * f.L, k = (.3 + .7 * bump(u, .2, .34)) * (e ? .66 : 1), y = s.ridge(z), x = e * .15 * (.6 + k);
    if (e && i % 2) continue;
    shard([x, y - .1, z], [x * 2.1, y + .5 * k, z + .42 * k], .085 * k + .012, i < 2 ? {kind: RIG.head, weight: () => .2} : undefined);
  }
  s.nape([0, f.hip + .12, -f.L - .26], .27, f.skull);
  feline(s, {long: .86, open: .8, sabre: .95, tooth: new T.Color('#8fd0f2'), ears: true});
  for (const e of BOTH) {
    m.spike(s.at(e * .4, .42, -.25), s.at(e * .62, .82, -.55), .17 * f.skull, {paint: s.skin, coat: COAT.skin, rig: HEAD});
    for (let i = 0; i < 4; i++) m.spike(s.at(e * .56, .05 - .17 * i, -.05), s.at(e * (.78 - .05 * i), -.04 - .26 * i, -.66), .1 * f.skull, {paint: new T.Color('#e4eef2'), coat: COAT.crest, rig: HEAD});
  }
  for (let i = 0; i < 4; i++) for (const e of BOTH) shard(s.at(e * .16, .5 + .05 * i, -.12 - .32 * i), s.at(e * (.3 + .06 * i), 1.15 + .16 * i, -.75 - .5 * i), .13 * f.skull, HEAD);
}
function kalisk(s: Kin) {
  const {f, m} = s, plate = s.skin, horn = new T.Color('#55515f');
  // Raw flesh first: the armour leaves it bare at every joint.
  m.tube([[0, f.hip - .06, f.L], [0, f.hip + .1, .3 * f.L], [0, f.hip + .08, -.42 * f.L], [0, f.hip, -f.L]], f.rows.map(([t, w, h]) => [t, w * f.W * .95, (h ?? w) * f.H * .95]), {sides: 18, steps: 24, paint: FLESH, coat: COAT.flesh, glow: .22, shape: (t, a) => 1 + .05 * Math.sin(t * 60 + a * 3), hollow: (_, a) => .45 + .55 * back(a)});
  s.plates(7, 7, {paint: (i, j) => mixed(s.l.hues[0], '#5c5868', ((i * 3 + j * 5) % 7) / 9), r: .19, lift: .36, reach: 1.7, peak: .55});
  s.prowler(.22, .19, {spur: horn, stance: .16, out: .14});
  // The rump closes in three broad plates, one over the other.
  for (let i = 0; i < 3; i++) for (const e of i ? [-1, 1] : [0]) m.ball([e * f.W * .36, f.hip + f.H * (.42 - .36 * i), f.L * (.84 - .02 * i)], [f.W * (i ? .48 : .56), f.H * .38, .2], {sides: 14, steps: 8, paint: mixed(s.l.hues[0], '#5c5868', .15 * i), coat: COAT.shell, shape: d => 1 + .16 * Math.max(0, d.y) * Math.max(0, -d.z)});
  for (const e of BOTH) {
    m.ball([e * f.W * 1.02, f.hip + .02, -.6 * f.L], [.17, .3, .3], {sides: 12, steps: 9, paint: plate, coat: COAT.shell, shape: d => 1 + .14 * Math.cos(d.y * 7)});
    // Raw strands left bare on the shoulder, the thigh and the elbow.
    for (const [z, way] of [[-.62, 0], [.64, Math.PI]] as const) for (let i = 0; i < 4; i++) {
      const x = f.W * .74 + .19 - .012 * i, zz = z * f.L - .12 + .085 * i, rig: Rig = {kind: RIG.leg, at: [e * f.W * .74, f.hip - .06, z * f.L], phase: way + (e > 0 ? Math.PI : 0), power: .5, weight: t => .15 + .35 * t};
      m.tube([[e * (x - .06), f.hip * .98, zz + .03], [e * x, f.hip * .84, zz], [e * (x - .02), f.hip * .66, zz + (z < 0 ? .06 : -.05)]], [[0, .008], [.5, .022], [1, .008]], {sides: 6, steps: 7, paint: new T.Color('#a0181a'), coat: COAT.flesh, glow: .35, rig});
    }
    m.spike([e * (f.W * .74 + .06), f.hip * .62, .5 * f.L], [e * (f.W * .74 + .12), f.hip * .95, .62 * f.L], .075, {paint: horn, coat: COAT.shell, rig: {kind: RIG.leg, at: [e * f.W * .74, f.hip - .06, .64 * f.L], phase: Math.PI + (e > 0 ? Math.PI : 0), power: .5, weight: () => .35}});
  }
  for (const [u, h, x] of [[-.72, .4, .1], [-.5, .56, -.12], [-.2, .5, .16], [.08, .82, 0], [.3, .56, -.2], [.42, .52, .2], [.66, .36, 0], [.8, .24, .12]] as const) {
    const z = u * f.L, y = s.ridge(z) - Math.abs(x) * .3;
    m.tube([[x, y - .16, z - .04], [x * 1.4, y + h * .5, z + .08 * h], [x * 1.7, y + h, z + .42 * h]], [[0, .09, .21 * (h + .3)], [.5, .05, .1 * (h + .3)], [1, .004]], {sides: 9, steps: 7, up: [0, 0, -1], paint: (t: number) => new T.Color('#2c2933').lerp(new T.Color('#7d7a88'), t), coat: COAT.horn});
  }
  s.nape([0, f.hip - .06, -f.L - .24], .3, f.skull, FLESH);
  for (let i = 0; i < 3; i++) for (const c of [-1.5, -.75, 0, .75, 1.5]) {
    const u = i / 2, w = f.W * .78 * (1 - u) + .31 * u, y = f.hip + .06 * (1 - u) - .04, z = -f.L * (.62 + .5 * u);
    m.ball([Math.sin(c) * w, y + Math.cos(c) * w * 1.04, z], [.17, .1, .17], {sides: 9, steps: 5, paint: mixed(s.l.hues[0], '#5c5868', ((i * 2 + c * 4 + 8) % 5) / 8), coat: COAT.shell, rig: {kind: RIG.head, weight: () => .2 + .75 * u}, shape: d => 1 + .3 * Math.max(0, d.z)});
  }
  s.skull([[0, .26], [.2, .74, .62], [.42, .82, .64], [.7, .66, .48], [.92, .44, .32], [1, .06]], [[0, .08, -.8], [0, .16, 0], [0, .02, .85], [0, -.18, 1.5]], {coat: COAT.shell, shape: (t, a) => 1 + .14 * Math.max(0, Math.cos(a * 5)) * back(a) * (1 - t)});
  s.maw({long: 1.35, wide: 1.22, open: .62, teeth: 9, size: .2});
  s.fangs({long: 1.42, wide: 1.26, y: u => -.16 - .12 * u, count: 9, size: .2});
  s.look(.62, .26, .62, .16);
  for (const e of BOTH) {
    for (let i = 0; i < 3; i++) m.spike(s.at(e * .5, .34 - .3 * i, -.2), s.at(e * (.86 + .04 * i), .56 - .42 * i, -.95), .13 * f.skull, {paint: horn, coat: COAT.shell, rig: HEAD});
    // Forked tongue, two living cords.
    m.tube([s.at(0, -.42, .6), s.at(e * .1, -.62, 1.4), s.at(e * .3, -.5, 1.95), s.at(e * .26, -.98, 2.35)], [[0, .07 * f.skull], [.6, .045 * f.skull], [1, .008]], {sides: 6, steps: 14, paint: new T.Color('#a0262a'), coat: COAT.flesh, rig: {kind: RIG.jaw, at: s.at(0, -.25, 0), power: 1, weight: () => 1}});
  }
}
function razorback(s: Kin) {
  const {f, m} = s, slate = new T.Color('#46504d');
  s.torso(0.25); s.prowler(.2, .21, {stance: .04});
  s.plates(7, 7, {paint: (i, j) => mixed('#46504d', '#2b3230', ((i * 5 + j * 3) % 7) / 7), r: .19, lift: .34, reach: 1.12, peak: .7, ends: [-.94, .62]});
  for (let i = 0; i < 26; i++) {
    const u = (i * .618) % 1, x = ((i * .377) % 1 - .5) * 1.5, z = (-.86 + 1.4 * u) * f.L, k = (.42 + .58 * bump(u, .3, .4)) * (1 - .35 * Math.abs(x)), y = s.ridge(z) - .08 * x * x, w = s.span(z);
    m.spike([Math.sin(x * .9) * w * .95, y - .1, z], [Math.sin(x) * w * 1.5, y + .52 * k, z + .36 * k], .042, {paint: i % 3 ? BONE : slate, bend: [0, .03, -.04]});
  }
  m.tube([[0, f.hip + .1, f.L * .86], [0, f.hip - .06, f.L + .2], [0, f.hip - .4, f.L + .24]], [[0, .07], [.6, .035], [1, .03]], {sides: 8, steps: 8, paint: s.skin, rig: {kind: RIG.tail, power: .3, weight: t => t}});
  for (let i = 0; i < 6; i++) m.spike([0, f.hip - .36, f.L + .24], [Math.sin(i * 1.05) * .07, f.hip - .62, f.L + .27 + Math.cos(i * 1.05) * .07], .032, {paint: s.dark, coat: COAT.crest, rig: {kind: RIG.tail, power: .3, weight: () => 1}});
  s.nape([0, f.hip - .02, -f.L - .3], .3, f.skull);
  // Shield of bone, drawn out into the horn that leads the charge.
  s.skull([[0, .24], [.2, .62, .56], [.42, .64, .56], [.64, .4, .38], [.84, .2, .2], [1, .02]], [[0, .06, -.8], [0, .16, 0], [0, .04, 1], [0, .06, 2.35]], {paint: BONE, coat: COAT.horn, shape: (t, a) => 1 + .1 * Math.max(0, Math.cos(a)) ** 6 + .05 * Math.sin(t * 38) * back(a)});
  s.maw({long: 1.25, wide: .84, open: .3, teeth: 5, size: .1});
  s.fangs({long: 1.2, wide: .84, y: () => -.2, count: 5, size: .1});
  s.look(.5, .1, .42, .12, BONE);
  for (const e of BOTH) {
    m.spike(s.at(e * .34, .44, .12), s.at(e * .62, 2.35, -.55), .27 * f.skull, {paint: BONE, bend: [e * .03, -.02, .06], rig: HEAD, sides: 9});
    for (let i = 0; i < 2; i++) m.spike(s.at(e * .5, -.05 - .2 * i, -.1), s.at(e * .84, .02 - .34 * i, -.72), .12 * f.skull, {paint: BONE, rig: HEAD});
  }
}
function lurker(s: Kin) {
  const {f, m} = s, amber = (i: number, j: number) => mixed('#7a3208', '#b8620f', ((i * 5 + j * 3) % 8) / 7);
  s.torso(0); s.prowler(.17, .17, {out: .2, stance: .08});
  s.plates(9, 7, {paint: amber, r: .175, lift: .14, reach: 1.25, peak: .12, ends: [-1, .9]});
  // The tail is a paddle of the same amber.
  const z = f.L * .8, y = f.hip - .04, rig: Rig = {kind: RIG.tail, power: .55, weight: t => t};
  m.tube([[0, y, z - .15], [0, y - .1, z + .4], [0, y - .3, z + .95], [0, y - .42, z + 1.5]], [[0, f.W * .66, f.H * .6], [.3, .22, .16], [.6, .3, .07], [.85, .17, .04], [1, .01]], {sides: 16, steps: 22, paint: (t: number, a: number) => mixed(s.l.hues[0], '#b85a12', Math.min(1, t * 1.7) * back(a)), coat: COAT.shell, rig, shape: (t, a) => 1 + .05 * Math.sin(t * 42) * flank(a)});
  for (let i = 0; i < 5; i++) for (const e of BOTH) m.ball([e * (.1 - .012 * i), y + .16 - .085 * i, z + .1 + .16 * i], [.11, .045, .13], {sides: 8, steps: 5, paint: amber(i, 2), coat: COAT.shell, rig: {...rig, weight: () => (.25 + .16 * i) / 1.6}});
  s.nape([0, f.hip + .06, -f.L - .16], .3, f.skull);
  // A funnel of muscle that ends in a ring of teeth: no jaw at all.
  s.skull([[0, .4], [.3, .96, .92], [.62, .94, .9], [.86, .86, .86], [.97, .9, .9], [1, .8]], [[0, 0, -.8], [0, .06, -.1], [0, .04, .5], [0, 0, 1.05]], {shape: (t, a) => 1 + .03 * Math.sin(t * 60) * (t > .4 ? 1 : 0) + .02 * Math.cos(a * 9), sides: 24});
  m.tube([s.at(0, 0, 1.08), s.at(0, 0, .5)], [[0, .74 * f.skull], [.3, .66 * f.skull], [1, .5 * f.skull]], {sides: 20, steps: 6, paint: (t: number) => new T.Color('#6a2014').lerp(new T.Color('#0a0202'), Math.min(1, t * 1.6)), coat: COAT.flesh, rig: HEAD});
  // Its lip stands ahead of the throat.
  for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * Math.PI; m.ball(s.at(Math.sin(a) * .8, Math.cos(a) * .8, 1.1), [.12 * f.skull, .12 * f.skull, .1 * f.skull], {sides: 7, steps: 5, paint: new T.Color('#a08063'), rig: HEAD}); }
  for (const [ring, many, long] of [[.72, 18, .26], [.52, 13, .2]] as const) for (let i = 0; i < many; i++) {
    const a = (i + ring) / many * 2 * Math.PI, c = Math.sin(a), d = Math.cos(a);
    m.spike(s.at(c * ring, d * ring, 1.16 - (.72 - ring)), s.at(c * (ring - long), d * (ring - long), 1.24 - (.72 - ring)), .075 * f.skull, {paint: TOOTH, rig: HEAD, sides: 5});
  }
  s.look(.8, .4, .1, .13);
}
function ravager(s: Kin) {
  const {f, m} = s, {L, W, H, hip} = f, armour = new T.Color('#8f8272');
  s.torso(0.6);
  for (const e of BOTH) {
    s.leg(e, W * .74, hip + .02, L * .3, e > 0 ? Math.PI : 0, {style: 'hind', r: .235, out: .08, reach: -L * .16, stride: .55});
    // Strong arms that hang ahead of the chest.
    const at: V = [e * W * .95, hip + .1, -L * .74], rig: Rig = {kind: RIG.arm, at, phase: e > 0 ? 0 : Math.PI, power: .35}, hand: V = [e * W * 1.05, hip - .56, -L * .74 - .36];
    m.tube([at, [e * (W * 1.14 + .06), hip - .3, -L * .74 + .08], hand], [[0, .12], [.28, .115], [.52, .07], [.75, .078], [1, .045]], {sides: 11, steps: 14, paint: s.skin, rig});
    for (let i = -1; i < 3; i++) m.spike([hand[0] + i * .035, hand[1], hand[2]], [hand[0] + i * .075, hand[1] - .17, hand[2] - .17], .024, {paint: BONE, bend: [0, .03, -.05], rig: {...rig, weight: () => 1}});
    m.ball([e * W * .98, hip + .14, -L * .7], [.1, .2, .2], {sides: 16, steps: 12, paint: armour, coat: COAT.shell, shape: d => 1 + .1 * Math.cos(d.y * 8) + .06 * Math.cos(d.z * 9)});
    for (let i = 0; i < 3; i++) m.spike([e * W * .9, hip + .26 - .08 * i, -L * .6 + .1 * i], [e * W * 1.25, hip + .42 - .1 * i, -L * .42 + .16 * i], .035, {paint: armour});
  }
  s.whip(1.75, .85, .02, (t, p, rig) => m.spike(p, [0, p[1] + .1 * (1.1 - t), p[2] + .1], .026 * (1.15 - t), {paint: s.dark, rig}));
  s.thorns(12, .17, {paint: s.dark, r: .04, peak: .3});
  const to: V = [0, hip + .5, -L - .32];
  s.nape(to, .2, f.skull); s.throat([0, hip + .1, -L * .82], [0, to[1] - .1, to[2] + .08], .27);
  s.crested(1.5, .32);
  m.ball([0, hip - .02, -L * .82], [W * .8, H * .56, .16], {sides: 14, steps: 9, paint: armour, coat: COAT.shell});
}
function ghost(s: Kin) {
  const {f, m} = s, {hip, W} = f, bone = s.skin, meat = FLESH, chest: V = [0, hip + .62, -.2];
  m.nape = [hip + .86, -.3];
  // Hunched spine of bare muscle; the bones lie over it.
  m.tube([[0, hip - .1, .06], [0, hip + .22, .1], chest, [0, hip + .92, -.3]], [[0, .16, .13], [.3, .13, .12], [.7, .33, .25], [1, .16, .16]], {sides: 18, steps: 22, up: [0, 0, 1], paint: meat, coat: COAT.flesh, shape: (t, a) => 1 + .05 * Math.sin(t * 48 + Math.cos(a) * 4)});
  m.ball([0, hip - .04, .04], [.21, .15, .16], {sides: 14, steps: 9, paint: bone, coat: COAT.horn, shape: d => 1 + .16 * Math.abs(d.x)});
  for (const e of BOTH) {
    for (let i = 0; i < 5; i++) { const y = hip + .74 - .1 * i, r = 1 - .1 * i; m.tube([[e * .3 * r, y + .05, .0], [e * .33 * r, y, -.24], [e * .16 * r, y - .07, -.44 + .035 * i], [e * .03, y - .05, -.45 + .035 * i]], [[0, .024], [.5, .034], [1, .02]], {sides: 7, steps: 9, paint: bone, coat: COAT.horn}); }
    // Domed shoulders, arms of tendons, forearms sheathed in bone.
    const at: V = [e * W * .95, hip + .8, -.16], rig: Rig = {kind: RIG.arm, at, phase: e > 0 ? 0 : Math.PI, power: .3}, elbow: V = [e * (W + .16), hip + .3, -.02], hand: V = [e * (W + .1), hip - .32, -.34], end = {...rig, weight: () => 1};
    m.ball([e * W * .9, hip + .86, -.13], [.165, .17, .2], {sides: 24, steps: 16, paint: bone, coat: COAT.horn, rig: {...rig, weight: () => .1}, shape: d => 1 + .04 * Math.cos(d.y * 12) - .2 * Math.max(0, -d.y) + .16 * Math.max(0, d.y) * Math.max(0, d.z) - .1 * Math.max(0, -d.x * e)});
    m.tube([at, mix3(at, elbow, .55), elbow], [[0, .1], [.5, .085], [1, .06]], {sides: 12, steps: 9, paint: meat, coat: COAT.flesh, shape: (t, a) => 1 + .12 * Math.cos(a * 5 + t * 4), rig: {...rig, weight: t => t * .5}});
    m.tube([elbow, mix3(elbow, hand, .5), hand], [[0, .06], [.22, .1, .12], [.7, .068], [1, .05]], {sides: 12, steps: 12, paint: bone, coat: COAT.horn, shape: (t, a) => 1 + .08 * Math.cos(a * 3) * (1 - t), rig: {...rig, weight: t => .5 + .5 * t}});
    m.spike([elbow[0], elbow[1] - .02, elbow[2] + .03], [elbow[0] + e * .02, elbow[1] + .24, elbow[2] + .16], .055, {paint: bone, rig: {...rig, weight: () => .5}});
    m.ball(hand, [.06, .07, .07], {sides: 9, steps: 6, paint: meat, coat: COAT.flesh, rig: end});
    // Blades: two long sickles per hand, and a thumb.
    for (const [i, long] of [[-.5, 1], [.5, .92], [1.4, .45]] as const) m.tube([[hand[0] + i * .05, hand[1] - .02, hand[2] - .03], [hand[0] + i * .07, hand[1] - .3 * long, hand[2] - .24 * long], [hand[0] + i * .05, hand[1] - .72 * long, hand[2] - .2 * long]], [[0, .03, .05], [.4, .02, .045], [1, .003]], {sides: 8, steps: 10, up: [0, 0, -1], paint: (t: number) => new T.Color('#b9a27c').lerp(new T.Color('#efe6c8'), t), coat: COAT.horn, rig: end});
    s.skin.copy(meat); s.leg(e, .16, hip, .04, e > 0 ? Math.PI : 0, {style: 'hind', r: .12, out: .16, reach: -.06, stride: .5}); s.skin.set(s.l.hues[0]);
    const leg: Rig = {kind: RIG.leg, at: [e * .16, hip, .04], phase: e > 0 ? Math.PI : 0, power: .5};
    m.tube([[e * .15, hip - .02, .02], [e * .22, hip * .62, -.13]], [[0, .11], [.4, .13], [1, .09]], {sides: 12, steps: 7, paint: meat, coat: COAT.flesh, rig: {...leg, weight: t => t * .4}, shape: (t, a) => 1 + .1 * Math.cos(a * 5)});
    for (const [y0, y1, z0, z1, w] of [[.5, .2, .06, .2, .075], [.17, .06, .15, .0, .06]] as const) m.tube([[e * .3, hip * y0, z0 - .06], [e * .32, hip * (y0 + y1) / 2, (z0 + z1) / 2 - .075], [e * .32, hip * y1, z1 - .06]], [[0, .03], [.3, w, w * .8], [1, .03]], {sides: 12, steps: 8, paint: bone, coat: COAT.horn, rig: {...leg, weight: t => .5 + .45 * t}});
    m.ball([e * .23, hip * .6, -.2], [.1, .13, .1], {sides: 11, steps: 8, paint: bone, coat: COAT.horn, rig: {...leg, weight: () => .42}});
    m.ball([e * .25, hip * .81, -.03], [.065, .19, .13], {sides: 11, steps: 8, paint: bone, coat: COAT.horn, rig: {...leg, weight: () => .22}});
  }
  for (let i = 0; i < 7; i++) m.spike([0, hip + .18 + .11 * i, .2 - .02 * i], [0, hip + .27 + .12 * i, .36 - .02 * i], .045, {paint: bone});
  m.ball([0, hip + .92, .02], [.27, .2, .22], {sides: 16, steps: 10, paint: bone, coat: COAT.horn, shape: d => 1 + .05 * Math.cos(d.x * 14)});
  s.rest([0, hip + .86, -.44], f.skull);
  // Smooth dome of bone low between the shoulders; the face hides under it.
  s.skull([[0, .3], [.2, .86, .84], [.5, .92, .86], [.78, .66, .6], [.95, .36, .32], [1, .06]], [[0, .3, -.8], [0, .3, 0], [0, .1, .8], [0, -.34, 1.42]], {paint: bone, coat: COAT.horn, shape: (t, a) => 1 + .1 * Math.max(0, Math.cos(a)) ** 8 + .03 * Math.cos(a * 6) - .12 * bump(t, .7, .06) * flank(a) ** 2, sides: 24});
  for (const e of BOTH) m.spike(s.at(e * .3, .9, -.2), s.at(e * .4, 1.5, -.95), .16 * f.skull, {paint: bone, rig: HEAD});
  s.maw({long: 1.05, wide: .8, open: .34, teeth: 7, size: .12, paint: bone, coat: COAT.horn, from: .3});
  s.fangs({long: 1.02, wide: .84, y: u => -.12 - .26 * u, count: 7, size: .13, from: .3});
  s.look(.56, .1, .86, .11, bone);
}
function ashmaw(s: Kin) {
  const {f, m} = s, slab = new T.Color('#2f2c2b');
  s.torso(0.1); s.prowler(.215, .21, {style: 'column', out: .16, stance: .05});
  // Cooled crust in raised slabs, the fire still running between them.
  for (let i = 0; i < 9; i++) for (const c of [-1.15, -.58, 0, .58, 1.15]) {
    const z = (-.84 + 1.7 * (i + (Math.abs(c) === .58 ? .5 : 0)) / 9) * f.L, w = s.span(z), h = s.ridge(z) - f.hip, k = (1 - .4 * Math.abs(z / f.L) ** 2) * (1 - .3 * Math.abs(c)), x = Math.sin(c) * w, y = f.hip + Math.cos(c) * h, up = .28 * k;
    m.tube([[x * .9, y - .08, z - .06], [x * 1.05, y + up * .5, z + .03], [x * 1.16, y + up, z + .2 * k]], [[0, .13 * k, .16 * k], [.5, .07 * k, .1 * k], [1, .006]], {sides: 5, steps: 3, up: [0, 0, -1], paint: slab, coat: COAT.stone});
  }
  // From afar only the four long veins still read.
  const near = m.detail > .3 ? 1 : 0;
  for (const e of BOTH) for (let i = 0; i < 11 * near; i += m.detail > .6 ? 1 : 3) {
    const z0 = (-.8 + 1.5 * i / 10) * f.L, path: V[] = [];
    for (let j = 0; j < 6; j++) {
      const c = .62 + .27 * j, z = z0 + .1 * Math.sin(i * 2.4 + j * 1.9), n = 1.012;
      path.push([e * Math.sin(c) * s.span(z) * n, f.hip + f.arch * f.L * (1 - (z / f.L) ** 2) + Math.cos(c) * (s.ridge(z) - f.hip - f.arch * f.L * (1 - (z / f.L) ** 2)) * n, z]);
    }
    m.tube(path, [[0, .004], [.3, .012], [.6, .008], [1, .003]], {sides: 4, steps: 9, paint: LAVA, coat: COAT.flesh, glow: 1.1});
    if (i % 2 && m.detail > .6) m.tube([path[2], mix3(path[2], [path[3][0], path[3][1], path[3][2] + .16], .6), [path[3][0], path[3][1] + .02, path[3][2] + .2]], [[0, .011], [1, .003]], {sides: 4, steps: 4, paint: LAVA, coat: COAT.flesh, glow: 1.1});
  }
  for (const c of [-.87, -.29, .29, .87]) {
    const path: V[] = []; for (let j = 0; j < 14; j++) { const z = (-.82 + 1.6 * j / 13) * f.L, a = c + .13 * Math.sin(j * 2.3 + c * 9), h = s.ridge(z) - f.hip; path.push([Math.sin(a) * s.span(z) * 1.03, f.hip + Math.cos(a) * h * 1.03, z]); }
    m.tube(path, [[0, .004], [.15, .018], [.5, .013], [.8, .019], [1, .004]], {sides: 4, steps: 26, paint: LAVA, coat: COAT.flesh, glow: 1.1});
  }
  for (const e of BOTH) for (const [z, r, way] of [[-.62, .23, 0], [.64, .22, Math.PI]] as const) for (let i = 0; i < 3 * near; i++) {
    const at: V = [e * f.W * .74, f.hip - .06, z * f.L], path: V[] = [];
    for (let j = 0; j < 6; j++) { const a = -.75 + .7 * i + .28 * Math.sin(j * 2.1 + i * 3), y = f.hip * (.98 - .13 * j), k = 1 - .045 * j; path.push([at[0] + e * (.05 + .02 * j + Math.cos(a) * r * .84 * k), y, at[2] + Math.sin(a) * r * 1.25 * k]); }
    m.tube(path, [[0, .003], [.3, .013], [.7, .01], [1, .003]], {sides: 4, steps: 9, paint: LAVA, coat: COAT.flesh, glow: 1.1, rig: {kind: RIG.leg, at, phase: way + (e > 0 ? Math.PI : 0), power: .5, weight: t => .1 + .5 * t}});
  }
  s.whip(1.05, 1.35, -.04, (t, p, rig) => m.spike([p[0], p[1] - .05, p[2]], [0, p[1] + .2 * (1.05 - t), p[2] + .12], .07 * (1.1 - t), {paint: slab, coat: COAT.stone, rig, sides: 5}));
  s.nape([0, f.hip - .02, -f.L - .24], .3, f.skull);
  s.skull([[0, .24], [.2, .7, .56], [.42, .74, .56], [.62, .5, .4], [.86, .36, .28], [1, .05]], [[0, .06, -.8], [0, .14, 0], [0, .04, .9], [0, -.12, 1.72]], {paint: BONE, coat: COAT.horn, shape: (t, a) => 1 + .14 * bump(t, .45, .08) * back(a) + .05 * Math.sin(t * 42) * flank(a)});
  s.maw({long: 1.5, wide: .98, open: .46, teeth: 8, size: .15, paint: mixed('#cdb48c', '#2b2827', .3), coat: COAT.horn});
  s.fangs({long: 1.55, wide: .98, y: u => -.16 - .08 * u, count: 8, size: .17});
  s.look(.55, .18, .5, .15, BONE);
  m.spike(s.at(0, .2, 1.5), s.at(0, .42, 1.62), .1 * f.skull, {paint: BONE, rig: HEAD});
  for (const e of BOTH) {
    m.spike(s.at(e * .42, .4, -.1), s.at(e * .82, 1.35, -1.35), .24 * f.skull, {paint: BONE, bend: [e * .04, -.03, .03], rig: HEAD, sides: 9});
    for (let i = 0; i < 3; i++) m.spike(s.at(e * .56, .1 - .22 * i, -.1), s.at(e * (.98 - .06 * i), .12 - .4 * i, -.95 + .1 * i), .13 * f.skull, {paint: BONE, rig: HEAD});
  }
}
/** Membrane held by an arm and its fingers: `root` and `tip` of each spoke, from the body outwards. */
function webbed(s: Kin, e: number, z: number, spokes: readonly (readonly [V, V])[], paint: (u: number, v: number) => T.Color, rig: Rig) {
  const last = spokes.length - 1;
  s.m.sheet((u, v) => {
    const i = Math.min(last - 1, Math.floor(u * last)), t = u * last - i, deep = v * (1 - .2 * Math.sin(Math.PI * t)), p = mix3(mix3(spokes[i][0], spokes[i + 1][0], t), mix3(spokes[i][1], spokes[i + 1][1], t), deep);
    return [e * p[0], p[1] - .05 * Math.sin(Math.PI * t) * Math.sin(Math.PI * v), z + p[2]];
  }, last * 6, 6, {paint, rig});
}
function razorwing(s: Kin) {
  const {f, m} = s, thong = new T.Color('#2b2a20');
  s.torso(0.4);
  for (const e of BOTH) {
    const at: V = [e * .13, .1, -.2], rig: Rig = {kind: RIG.wing, at, power: e}, wrist: V = [.78, .62, -.34], end = (t: number): Rig => ({...rig, weight: () => t});
    const tips: V[] = [[.16, .02, .62], [.72, .1, .7], [1.24, .34, .56], [1.66, .66, .32], [1.98, 1.02, .02]], roots: V[] = [[.13, .1, -.18], [.5, .4, -.24], wrist, wrist, wrist];
    m.tube([at, [e * .46, .42, -.14], [e * wrist[0], wrist[1], -.2 + wrist[2]]], [[0, .075], [.35, .058], [.55, .042], [.8, .05], [1, .04]], {sides: 10, steps: 12, paint: s.skin, rig: {...rig, weight: t => t * .4}});
    webbed(s, e, -.2, roots.map((r, i) => [r, tips[i]] as const), (u, v) => new T.Color('#4a4a24').lerp(new T.Color('#8a6a3a'), Math.min(1, .25 + .55 * u + .35 * v)), rig);
    tips.slice(1).forEach((tip, i) => { const r = roots[i + 1], a: V = [e * r[0], r[1], -.2 + r[2]], b: V = [e * tip[0], tip[1], -.2 + tip[2]]; m.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .05, (a[2] + b[2]) / 2 - .05], b], [[0, .026], [.6, .016], [1, .004]], {sides: 6, steps: 8, paint: thong, coat: COAT.horn, rig: {...rig, weight: t => .4 + (.2 * (i + 1)) * t}}); });
    // The hook that grips the bark.
    for (const i of [-1, 1]) m.spike([e * wrist[0], wrist[1], -.2 + wrist[2]], [e * (wrist[0] + .05 * i), wrist[1] + .24, -.3 + wrist[2] - .06 * i], .032, {paint: BONE, bend: [e * .05 * i, .02, -.03], rig: end(.4)});
    for (const [z, long] of [[.34, 1], [-.3, .74]] as const) {
      const hip: V = [e * .14, -.08, z], foot: V = [e * .2, -.08 - .52 * long, z + .12], limb: Rig = {kind: RIG.leg, at: hip, phase: e, power: .15};
      m.tube([hip, [e * .23, -.08 - .22 * long, z - .1], [e * .2, -.08 - .4 * long, z + .1], foot], [[0, .08], [.3, .075 * long], [.6, .038], [1, .03]], {sides: 9, steps: 12, paint: s.skin, rig: limb});
      for (let i = -1; i < 2; i++) m.spike(foot, [foot[0] + i * .07, foot[1] - .12, foot[2] - .1], .022, {paint: BONE, bend: [0, 0, -.05], rig: {...limb, weight: () => 1}});
    }
  }
  const tail = s.whip(1.5, .7, .14, (t, p, rig) => { if (Math.round(t * 13) % 2) m.spike(p, [0, p[1] + .12 * (1.1 - t) + .02, p[2] + .1], .022, {paint: BONE, rig}); }), tip: Rig = {kind: RIG.tail, power: .75, weight: () => 1};
  m.leaf(tail, [0, .1, 1], [0, 1, 0], .42, .085, {paint: BONE, coat: COAT.horn, rig: tip, both: true, fall: 0, rows: 5}); m.spike(tail, [.0, tail[1] + .2, tail[2] + .06], .03, {paint: BONE, rig: tip});
  s.thorns(8, .13, {paint: thong, r: .03});
  s.nape([0, .2, -.92], .115, f.skull); s.throat([0, .04, -.46], [0, .12, -.84], .15); s.crested(1.15, .5);
}
function vermin(s: Kin) {
  const {f, m} = s, dark = new T.Color(s.l.hues[1]), amber = s.skin, band = (n: number) => (t: number) => amber.clone().lerp(dark, Math.sin(t * n) > .45 ? .92 : 0);
  // Thorax in three armoured rings, a waist like a thread, a heavy sting.
  m.tube([[0, .02, .34], [0, .1, .06], [0, .12, -.28], [0, .06, -.52]], [[0, .07], [.24, .2, .21], [.34, .17, .18], [.56, .25, .26], [.7, .19, .2], [.86, .2, .2], [1, .07]], {sides: 20, steps: 28, paint: (t: number, a: number) => (bump(t, .3, .1) + bump(t, .8, .1) > .5 || Math.cos(a) < .25 && Math.cos(a) > -.35 ? dark : amber), coat: COAT.shell});
  m.tube([[0, .02, .3], [0, -.02, .52], [0, -.24, .96], [0, -.62, 1.3]], [[0, .05], [.14, .06], [.4, .27, .29], [.62, .24, .25], [.86, .1], [1, .008]], {sides: 20, steps: 34, paint: band(38), coat: COAT.shell, shape: t => 1 + .035 * Math.sin(t * 38), rig: {kind: RIG.tail, power: .3, weight: t => t}});
  for (const e of BOTH) {
    for (const [z, long, lift, wide] of [[-.24, 1.45, .5, .27], [.02, 1.05, .22, .21]] as const) {
      const at: V = [e * .1, .28, z], rig: Rig = {kind: RIG.wing, at, power: e * 1.3}, dir: V = [.6, lift, .72], shape = (t: number) => Math.sin(Math.PI * Math.min(1, .06 + .9 * t ** .8)) ** .75;
      m.sheet((u, v) => [e * (.1 + dir[0] * long * u), .28 + dir[1] * long * u, z + dir[2] * long * u + (v - .3) * 2 * wide * shape(u)], 16, 6, {rig, paint: (u, v) => new T.Color('#c06a70').lerp(new T.Color('#5c2a22'), Math.min(1, .8 * bump((u * 6 + v * 2) % 1, 0, .1) + .8 * bump((v * 4) % 1, 0, .1)))});
      m.tube([at, [e * (.1 + dir[0] * long * .5), .28 + dir[1] * long * .5, z + dir[2] * long * .5 - .6 * wide], [e * (.1 + dir[0] * long), .28 + dir[1] * long, z + dir[2] * long]], [[0, .024], [.5, .014], [1, .004]], {sides: 6, steps: 9, paint: dark, coat: COAT.horn, rig});
    }
    for (const [i, z] of [-.36, -.12, .14].entries()) {
      const at: V = [e * .16, -.02, z], rig: Rig = {kind: RIG.leg, at, phase: i + e, power: .18}, knee: V = [e * .4, -.1, z - .12 + .1 * i], heel: V = [e * .36, -.44, z - .04 + .12 * i], foot: V = [e * .3, -.66, z - .16 + .14 * i];
      m.tube([at, knee, heel, foot], [[0, .055], [.3, .06], [.4, .036], [.62, .042], [1, .012]], {sides: 8, steps: 14, paint: (t: number) => t > .25 && t < .55 ? amber : dark, coat: COAT.shell, rig});
      for (const k of BOTH) m.spike(foot, [foot[0] + k * .05, foot[1] - .1, foot[2] - .07], .016, {paint: s.dark, bend: [0, 0, -.03], rig: {...rig, weight: () => 1}});
    }
    for (let i = 0; i < 2; i++) m.spike([e * .13, .26, -.42 + .22 * i], [e * .24, .42, -.24 + .24 * i], .04, {paint: i ? dark : amber});
  }
  m.nape = [.08, -.5]; s.rest([0, .1, -.72], f.skull);
  s.skull([[0, .3], [.25, .86, .8], [.55, .84, .76], [.85, .52, .44], [1, .08]], [[0, .1, -.8], [0, .2, 0], [0, .06, .7], [0, -.2, 1.2]], {coat: COAT.shell, paint: (t: number, a: number) => (Math.abs(Math.sin(a)) > .8 || t < .3 ? dark : amber), shape: (t, a) => 1 + .12 * Math.max(0, Math.cos(a * 3)) * back(a)});
  s.maw({long: .85, wide: .8, open: .5, teeth: 5, size: .16, paint: dark, coat: COAT.shell});
  s.fangs({long: .95, wide: .82, y: () => -.24, count: 6, size: .17});
  for (const e of BOTH) {
    m.ball(s.at(e * .74, .32, .44), [.2, .28, .4].map(v => v * f.skull) as V, {sides: 14, steps: 10, paint: s.eye, coat: COAT.flesh, glow: .5, rig: HEAD});
    m.spike(s.at(e * .16, .78, .3), s.at(e * .26, 1.3, 1.05), .11 * f.skull, {paint: dark, bend: [0, .07, -.02], rig: HEAD});
    // Hooked mandibles, ahead of the mouth.
    m.tube([s.at(e * .56, -.2, .5), s.at(e * .8, -.2, 1.3), s.at(e * .5, -.5, 2), s.at(e * .3, -1, 1.95)], [[0, .13 * f.skull], [.5, .09 * f.skull], [1, .008]], {sides: 8, steps: 14, paint: dark, coat: COAT.horn, rig: {kind: RIG.jaw, at: s.at(0, -.2, .4), power: .5, weight: () => 1}});
  }
}

const makers: Record<CampaignBeast, (s: Kin) => void> = {'hell-hound-stalker': hellHound, 'river-ghost-brute': ghost, 'kalisk-juvenile': kalisk, 'cryostalker-alpha': cryostalker, 'lv1201-winged-vermin': vermin,
  'razorback-grazer': razorback, 'amber-mire-lurker': lurker, 'bonecrest-ravager': ravager, 'canopy-razorwing': razorwing, 'volcanic-ashmaw': ashmaw};
export function campaignBody(l: Beast, detail = 1) { const s = new Kin(l, detail); makers[l.kin!](s); return s.m.done(); }
