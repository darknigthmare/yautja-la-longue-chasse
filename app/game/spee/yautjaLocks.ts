import * as T from 'three';
import {clad} from './matter';
import type {Sculpture} from './sculpt';

/** The locks of a hunter. They are living flesh, not hair: heavy, elastic at the root, free at the tip.
 * Each lock is a chain that falls, lags behind the head, and rests on the neck, the shoulders and the back. */
export type LockLook = {
  /** Where they grow: all around the crown, from the top of the skull only, on the back half in a veil, or nowhere. */ from: 'rim' | 'top' | 'veil' | 'none';
  color: string; count?: number; long?: number; thick?: number;
  /** How much of the girth is lost at the tip, 0 to 1. */ taper?: number;
  /** Surface: smooth, in rings like a tail, or in plaits. */ grain?: 'smooth' | 'ringed' | 'plait';
  /** What is slipped on them: long tubes, short rings, cord in several turns, beads. */ band?: 'sleeve' | 'ring' | 'wrap' | 'bead'; ring?: string; rings?: number;
  /** One lock in three takes this colour. */ streak?: string; /** Colour of the last quarter. */ tips?: string; /** Stiff little quills behind the jaw. */ quills?: string;
  /** How unequal the lengths are, 0 to 1. */ uneven?: number;
  /** Gathered behind the nape, high behind the crown, or in one long tail that ends in a mace. */ tied?: 'nape' | 'high' | 'mace';
};
/** One lock at rest in the space of the neck: nodes at equal distances from root to tip. */
export type Strand = {points: T.Vector3[]; r: number; /** How far out it lies on the others. */ layer: number; tied: boolean; /** Short and stiff. */ quill?: boolean; tint: number};
/** What the locks cannot enter: a capsule, in the space of the neck, of the trunk, or at a shoulder joint. */
export type Bar = {on: 'neck' | 'trunk' | 'shoulder-1' | 'shoulder1'; a: T.Vector3; b: T.Vector3; r: number};

export const lockTuning = {
  step: 1 / 60, most: 4, gravity: 9.8, damp: .974, /** How much the first nodes keep the shape of the root. */ hold: [1, 1, .3, .09], bend: .07, /** Share of a bend that gives no speed. */ dull: .5, /** What the air takes from the thinnest, each step. */ drag: .035, passes: 3, grip: .3,
  /** Beyond this speed the head carries the locks with it, in m/s. */ carry: 9, /** Up and down: a change of posture is no fall. */ lift: 2.2, /** Heavy locks in air: beyond this speed around the head they are held back, in m/s. */ fling: 2.6, /** Slower than this they are only settling, and the skin they lie on stops them, in m/s. */ lull: .07, /** Share of the head's speed that the air around the locks shares. */ wake: .8, /** And the turn, in radians a second: a body spun by the camera takes its locks along. */ spin: 6.5, /** A jump of so many metres, or a gap of so many seconds, is not a movement. */ jump: 3, gap: .3, settle: 120,
  /** Metres from the eye: beyond the first the chains move every other frame, beyond the second they go stiff with the head. */ near: 10, far: 32,
};
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI, sin, cos, abs, max, min, floor, sqrt} = Math, clamp = T.MathUtils.clamp, smooth = T.MathUtils.smoothstep;
const noise = (i: number, k: number) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - floor(x); };
const NECK = .831, NAPE = V(0, .0, .225), HIGH = V(0, .33, .2), MACE = V(0, .02, .21);

/** Places the roots on the skull and lets the locks leave it: outwards, then down. */
export function strandsOf(o: LockLook, clay: Pick<Sculpture, 'cast'>): Strand[] {
  if (o.from === 'none') return [];
  const count = o.count ?? 52, long = o.long ?? .54, thick = o.thick ?? .0135, nodes = o.tied === 'mace' ? 14 : long > .75 ? 10 : 8, centre = V(0, .19, .03), out: Strand[] = [];
  // `tilt`: from the edge of the crown to the nape; `fan`: from one temple to the other over the top.
  const rows = o.from === 'top' ? [[-.2, .62], [.08, .66], [.36, .7], [.66, .7], [.98, .62]] : o.from === 'veil' ? [[.2, 1.5], [.42, 1.72], [.64, 1.9], [.88, 2.1], [1.12, 2.2]] : [[.08, 1.92], [.38, 2.02], [.7, 2.1], [1.04, 2.2]];
  const share = rows.map(([tilt, fan]) => fan * cos(tilt)), all = share.reduce((a, b) => a + b, 0);
  let id = 0;
  /** The first rows of the sides come forward, the others stay behind. */
  const side = (k: number, a: number) => o.tied ? -.1 : o.from === 'top' ? long > .5 && abs(a) > .42 && k < 4 ? .3 : 0 : smooth(abs(a), .9, 1.35) * (o.from === 'veil' ? [.6, .3, 0, 0, 0][k] : [.55, .24, -.1, -.2][k]);
  const grow = (dir: T.Vector3, r: number, l: number, layer: number, quill = false, ahead = 0) => {
    const at = centre.clone().addScaledVector(dir, clay.cast(centre, dir) - .012), step = l / (nodes - 1), points = [at.clone()], d = dir.clone(), down = V(0, -1, .0);
    // They leave the skull almost flat: backwards from the top, straight down from the sides.
    if (!quill) { const back = o.from === 'top' ? Number(ahead <= 0) : smooth(dir.y, .35, .9), flow = V(0, back - 1, back - ahead * (1 - back)).normalize(); flow.addScaledVector(dir, -flow.dot(dir)).normalize(); d.multiplyScalar(o.from === 'top' ? .3 : .42).add(flow).normalize(); }
    for (let j = 1; j < nodes; j++) { points.push(points[j - 1].clone().addScaledVector(d, step)); d.lerp(down, quill ? .06 : min(.75, .12 + step * 3)).normalize(); }
    out.push({points, r, layer, tied: !!o.tied && !quill, quill, tint: id++});
  };
  rows.forEach(([tilt, fan], k) => {
    const n = max(2, Math.round(count * share[k] / all));
    for (let i = 0; i < n; i++) {
      const a = ((i + .5 + .5 * (k % 2) * (i % 2 ? .3 : -.3)) / n * 2 - 1) * fan, b = tilt + .05 * (noise(id, 1) - .5);
      grow(V(sin(a) * cos(b), cos(a) * cos(b), sin(b)).normalize(), thick * (.86 + .28 * noise(id, 2)), long * (1 - (o.uneven ?? .16) * noise(id, 3)) * (k > 1 && o.from !== 'top' ? 1.06 : 1), (rows.length - 1 - k) / (rows.length - 1), false, side(k, a));
    }
  });
  // From the temples, in front of the shoulders and down the chest.
  if (o.from !== 'top' && !o.tied) for (const s of [-1, 1]) for (let i = 0, n = Math.round(count * .07); i < n; i++) { const a = s * (1.12 + .66 * (i + .5) / n), b = -.1 + .06 * (i % 2); grow(V(sin(a) * cos(b), cos(a) * cos(b), sin(b)).normalize(), thick * (.84 + .2 * noise(id, 2)), long * (.92 - (o.uneven ?? .16) * noise(id, 3)), .5 * (i % 2), false, .62); }
  if (o.quills) for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = s * (1.42 + .07 * i), b = -.22 + .09 * (i % 3); grow(V(sin(a) * cos(b), cos(a) * cos(b), sin(b)).normalize(), .0026, .1 + .03 * noise(i, 5), 0, true); }
  return out;
}

/** The volumes of a body of this build. `pads`: radius of what each shoulder wears. */
export function barsOf(build: {bulk: number; belly: number}, pads: readonly [number, number] = [0, 0]): Bar[] {
  const g = build.bulk, w = max(build.belly * .82, g);
  return [
    {on: 'neck', a: V(0, .2, .035), b: V(0, .2, .035), r: .142}, {on: 'neck', a: V(0, .09, -.03), b: V(0, .0, -.01), r: .098},
    {on: 'trunk', a: V(0, .7, .02), b: V(0, .86, 0), r: .098 * g}, {on: 'trunk', a: V(-.3, .655, .012), b: V(.3, .655, .012), r: .106 * g},
    {on: 'trunk', a: V(-.095 * g, .2, .0), b: V(-.1 * g, .58, .0), r: .148 * w}, {on: 'trunk', a: V(.095 * g, .2, .0), b: V(.1 * g, .58, .0), r: .148 * w},
    ...([-1, 1] as const).map((s, i): Bar => ({on: `shoulder${s}` as Bar['on'], a: V(0, .0, 0), b: V(0, -.1, 0), r: max(.098 * g, pads[i])})),
  ];
}

/** A skeleton without bones: the chains write its matrices, so every material that knows skins can draw the locks. */
export class Locks extends T.Skeleton {
  readonly nodes: number; readonly count: number; private readonly rest: Float32Array; private readonly bent: Float32Array; private readonly turn: Float32Array; private readonly x: Float32Array; private readonly old: Float32Array; private readonly was: Float32Array; private readonly size: Float32Array;
  private readonly head = new T.Matrix4(); private readonly from: Float32Array; private readonly to: Float32Array; private readonly ends: Float32Array; private lastTime = NaN; private spare = 0; private scale = 1;
  private readonly at = new Map<Bar['on'], T.Object3D>(); /** Wind of the place, in m/s². */ readonly wind = new T.Vector3(); private readonly balls: number[]; time = 0; still = false; /** Metres from the last eye that saw them. */ far = 0; private odd = false; private readonly drawn = new T.Matrix4(); private stiff?: Float32Array;
  constructor(readonly strands: readonly Strand[], readonly bars: readonly Bar[], readonly root: T.Object3D, calm?: Float32Array, private readonly knot = NAPE) {
    const n = strands[0]?.points.length ?? 0, all = n * strands.length;
    const bones = strands.length * bonesOf(n);
    super(new Array(bones).fill(null) as unknown as T.Bone[], new Array(bones).fill(new T.Matrix4()) as T.Matrix4[]);
    this.nodes = n; this.count = strands.length; const make = () => new Float32Array(all * 3);
    this.rest = make(); this.bent = new Float32Array(bones * 3); this.turn = new Float32Array(bones * 3); this.x = make(); this.old = make(); this.was = make(); this.goal = make(); this.size = new Float32Array(this.count);
    this.from = new Float32Array(bars.length * 6); this.to = new Float32Array(bars.length * 6); this.ends = new Float32Array(bars.length * 6);
    strands.forEach((s, i) => { this.size[i] = s.points[0].distanceTo(s.points[1]); s.points.forEach((p, j) => p.toArray(this.rest, (i * n + j) * 3)); });
    for (let i = 0; i < strands.length; i++) for (let b = 0, k = bonesOf(n); b < k; b++) { curveAt(this.rest, i * n, n, b / PARTS, P, C); P.toArray(this.bent, (i * k + b) * 3); C.toArray(this.turn, (i * k + b) * 3); }
    this.balls = bars.map(b => b.a.distanceTo(b.b) / 2 + b.r);
    if (calm) this.x.set(calm); else this.settle();
    this.old.set(this.x); this.calm = this.x.slice();
  }
  /** How they hang from a body that stands still, in the space of the neck. */ readonly calm: Float32Array;
  /** Tells where the volumes are. Without a trunk the locks only know the head. */
  bind(trunk: T.Object3D) { for (const on of ['shoulder-1', 'shoulder1'] as const) { const j = trunk.getObjectByName(on); if (j) this.at.set(on, j); } this.at.set('trunk', trunk); }
  /** World position of a node, for tests and sparks. */
  node(i: number, j: number, out: T.Vector3) { return out.fromArray(this.x, (i * this.nodes + j) * 3); }
  private settle() {
    const upright = new T.Matrix4(), side = new T.Matrix4(); this.scale = 1; this.x.set(this.rest); this.old.set(this.rest); this.was.set(this.rest);
    this.bars.forEach((b, k) => { const m = b.on === 'neck' ? upright : b.on === 'trunk' ? side.makeTranslation(0, -NECK, 0) : side.makeTranslation(b.on === 'shoulder1' ? .35 : -.35, .641 - NECK, 0); this.lay(b, m, k); }); this.from.set(this.to);
    for (let i = 0; i < lockTuning.settle * (this.nodes > 10 ? 6 : 1); i++) this.step(1, upright, 0, -1, 0, .9);
  }
  private lay(b: Bar, m: T.Matrix4, k: number) { P.copy(b.a).applyMatrix4(m).toArray(this.to, k * 6); P.copy(b.b).applyMatrix4(m).toArray(this.to, k * 6 + 3); }
  override update() {
    if (!this.count) return;
    const m = this.root.matrixWorld;
    if (this.far > lockTuning.far) this.follow(m);
    else {
      const slow = this.far > lockTuning.near && this.lastTime === this.lastTime;
      if (slow && this.time !== this.lastTime && (this.odd = !this.odd)) { this.carry(D16.copy(this.drawn).invert().premultiply(m)); this.drawn.copy(m); }
      else { if (this.time !== this.lastTime) this.advance(m, slow ? 2 : 1); this.write(m); this.drawn.copy(m); }
    } if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
  /** Seen from afar: the shape at rest, carried by the head. */
  private follow(m: T.Matrix4) {
    const out = this.boneMatrices; if (!out) return; this.lastTime = NaN;
    if (!this.stiff) { const id = new T.Matrix4(); this.x.set(this.calm); this.scale = 1; this.write(id); this.stiff = out.slice(); }
    out.set(this.stiff); this.carry(m);
  }
  /** Moves what is drawn as one piece. */
  private carry(m: T.Matrix4) {
    const l = this.boneMatrices!, e = m.elements;
    for (let i = 0; i < l.length; i += 4) { const a = l[i], b = l[i + 1], d = l[i + 2], w = l[i + 3]; for (let k = 0; k < 3; k++) l[i + k] = e[k] * a + e[4 + k] * b + e[8 + k] * d + e[12 + k] * w; }
  }
  /** Hangs still at once, wherever the head is. */
  reset(m = this.root.matrixWorld) { const {x, calm} = this; for (let i = 0; i < x.length; i += 3) P.fromArray(calm, i).applyMatrix4(m).toArray(x, i); this.old.set(x); this.head.copy(m); this.spare = 0; this.measure(m); this.from.set(this.to); this.pin(m); this.was.set(this.goal); }
  private readonly goal: Float32Array;
  private measure(m: T.Matrix4) { this.scale = m.getMaxScaleOnAxis(); this.bars.forEach((b, k) => { const o = b.on === 'neck' ? null : this.at.get(b.on); if (b.on === 'neck') this.lay(b, m, k); else if (o) this.lay(b, o.matrixWorld, k); else for (let i = 0; i < 6; i++) this.to[k * 6 + i] = 1e9; }); }
  /** Where the roots want their first nodes. */
  private pin(m: T.Matrix4) { const {goal, rest, nodes, count} = this; for (let i = 0; i < count; i++) for (let j = 0; j < 4; j++) { const q = (i * nodes + j) * 3; P.fromArray(rest, q).applyMatrix4(m).toArray(goal, q); } }
  private advance(m: T.Matrix4, pace: number) {
    const t = lockTuning, dt = this.time - this.lastTime, e = m.elements, h = this.head.elements, dx = e[12] - h[12], dy = e[13] - h[13], dz = e[14] - h[14], far = Math.hypot(dx, dy, dz);
    this.lastTime = this.time;
    if (!(dt >= 0 && dt <= t.gap) || far > t.jump * m.getMaxScaleOnAxis() || this.still) { this.reset(m); return; }
    this.measure(m); this.pin(m);
    const over = far > t.carry * dt ? 1 - t.carry * dt / far : 0, rise = Math.abs(dy) * (1 - over) > t.lift * dt ? dy - Math.sign(dy) * t.lift * dt : dy * over;
    if (over || rise) for (const l of [this.x, this.old, this.was, this.from]) for (let i = 0; i < l.length; i += 3) { l[i] += dx * over; l[i + 1] += rise; l[i + 2] += dz * over; }
    H.setFromRotationMatrix(this.head); Q.setFromRotationMatrix(m); Q.multiply(H.invert()); if (Q.w < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w); const angle = 2 * Math.acos(min(1, Q.w));
    if (angle > t.spin * dt) { Q.slerp(H.identity(), t.spin * dt / angle); O.setFromMatrixPosition(m); for (const l of [this.x, this.old, this.was]) for (let i = 0; i < l.length; i += 3) P.fromArray(l, i).sub(O).applyQuaternion(Q).add(O).toArray(l, i); }
    // The world is upright whatever the body does: a hunter who falls lets the locks fall too.
    const h1 = t.step * pace; this.spare = min(this.spare + dt, t.most * h1); const n = floor(this.spare / h1 + .001); this.spare = max(0, this.spare - n * h1);
    const w = this.wind, gust = .5 + .5 * sin(this.time * 1.7) * sin(this.time * .63 + 1);
    if (n) this.flow.set(dx * (1 - over), dy - rise, dz * (1 - over)).multiplyScalar(t.wake / n);
    for (let s = 1; s <= n; s++) this.step(s / n, m, w.x * gust / t.gravity, -1 + w.y * gust / t.gravity, w.z * gust / t.gravity, t.damp ** pace, h1);
    if (n) { this.was.set(this.goal); this.from.set(this.to); this.head.copy(m); }
  }
  /** How far the air near the head moves in a step. */ private readonly flow = new T.Vector3();
  private step(k: number, m: T.Matrix4, gx: number, gy: number, gz: number, damp: number, h = lockTuning.step) {
    const {x, old, rest, was, goal, nodes: n, strands, size, scale, bars, from, to, ends} = this, t = lockTuning, fall = t.gravity * h * h, first = this.lastTime !== this.lastTime, {x: fx, y: fy, z: fz} = this.flow;
    for (let i = 0; i < ends.length; i++) ends[i] = from[i] + (to[i] - from[i]) * k;
    for (let i = 0; i < strands.length; i++) {
      const s = strands[i], base = i * n * 3, l = size[i] * scale, air = damp * (n === 14 ? .975 : 1) * (1 - t.drag * clamp(.012 / s.r - .8, 0, 1)), stiff = s.quill ? .5 : t.bend * clamp(s.r / .013, .5, 1.8);
      for (let j = 0; j < n; j++) {
        const q = base + j * 3, hold = s.quill ? .7 : t.hold[j] ?? 0;
        if (j > 1) {
          const sx = x[q] - old[q] - fx, sy = x[q + 1] - old[q + 1] - fy, sz = x[q + 2] - old[q + 2] - fz, speed = sqrt(sx * sx + sy * sy + sz * sz), keep = speed > t.fling * h ? air * t.fling * h / speed : speed < t.lull * h ? air * .9 : air;
          for (let a = 0; a < 3; a++) { const p = x[q + a], v = (p - old[q + a]) * keep; old[q + a] = p; x[q + a] = p + v + (1 - keep) * (a ? a > 1 ? fz : fy : fx) + fall * (a ? a > 1 ? gz : gy : gx); }
        }
        if (hold && j < 4) for (let a = 0; a < 3; a++) { const g = first ? rest[q + a] : was[q + a] + (goal[q + a] - was[q + a]) * k; x[q + a] += (g - x[q + a]) * hold; if (j < 2) old[q + a] = x[q + a]; }
        // They bend like flesh: each length wants to go on as the one before.
        if (j > 1) for (let a = 0; a < 3; a++) { const f = (2 * x[q - 3 + a] - x[q - 6 + a] - x[q + a]) * stiff; x[q + a] += f; old[q + a] += f * t.dull; }
      }
      for (let pass = 0; pass <= t.passes; pass++) {
        const last = pass === t.passes;
        for (let j = 2; j < n; j++) {
          const q = base + j * 3, p = q - 3; let ax = x[q] - x[p], ay = x[q + 1] - x[p + 1], az = x[q + 2] - x[p + 2]; const d = sqrt(ax * ax + ay * ay + az * az) || 1e-6, f = (d - l) / d, up = last || j === 2 ? 0 : .4; ax *= f; ay *= f; az *= f;
          x[q] -= ax * (1 - up); x[q + 1] -= ay * (1 - up); x[q + 2] -= az * (1 - up); if (up) { x[p] += ax * up; x[p + 1] += ay * up; x[p + 2] += az * up; }
        }
        if (last || s.quill) break;
        if (pass === t.passes - 1) for (let j = 2; j < n; j++) {
          const q = base + j * 3;
          for (let c = 0; c < bars.length; c++) {
            const e = c * 6, ball = this.balls[c] * scale + s.r * 3, mx = x[q] - (ends[e] + ends[e + 3]) / 2, my = x[q + 1] - (ends[e + 1] + ends[e + 4]) / 2, mz = x[q + 2] - (ends[e + 2] + ends[e + 5]) / 2; if (mx * mx + my * my + mz * mz > ball * ball) continue;
            const bx = ends[e + 3] - ends[e], by = ends[e + 4] - ends[e + 1], bz = ends[e + 5] - ends[e + 2], px = x[q] - ends[e], py = x[q + 1] - ends[e + 1], pz = x[q + 2] - ends[e + 2], bb = bx * bx + by * by + bz * bz, u = bb ? clamp((px * bx + py * by + pz * bz) / bb, 0, 1) : 0;
            const ox = px - bx * u, oy = py - by * u, oz = pz - bz * u, r = (bars[c].r + s.r * (1 + 1.7 * s.layer)) * scale, dd = ox * ox + oy * oy + oz * oz; if (dd >= r * r || dd < 1e-9) continue;
            const o = r / sqrt(dd) - 1; x[q] += ox * o; x[q + 1] += oy * o; x[q + 2] += oz * o;
            // Skin and armour hold them back a little.
            for (let a = 0; a < 3; a++) old[q + a] += (x[q + a] - old[q + a]) * t.grip;
          }
        }
      }
    }
    this.tie(m);
  }
  /** Gathered locks are stretched to the knot, then run together. */
  private tie(m: T.Matrix4) {
    const {strands, nodes: n, x, scale} = this; if (!strands[0]?.tied) return;
    const mace = n === 14; P.copy(this.knot).applyMatrix4(m); let last = 0;
    this.knots ??= strands.map(s => max(1, Math.round(s.points[0].distanceTo(this.knot) * 1.12 / s.points[0].distanceTo(s.points[1]))));
    for (let i = 0; i < strands.length; i++) if (strands[i].tied) {
      const k = min(n - 1, this.knots[i]), root = i * n * 3, a = i * 2.4, r = (mace ? .032 : .04) * scale * sqrt((i + .5) / strands.length); last = max(last, n - k);
      // Stretched from the root to the knot, over the skull and never through it.
      E.set(cos(a) * r, 0, sin(a) * r).add(P); D.fromArray(x, root); this.node0.fromArray(this.ends, 0); const skull = this.bars[0].r * scale + strands[i].r * scale;
      for (let j = 1; j <= k; j++) { const q = root + j * 3; O.lerpVectors(D, E, j / k); C.subVectors(O, this.node0); const d = C.length(); if (d < skull) O.addScaledVector(C, skull / d - 1); for (let c = 0; c < 3; c++) { const f = (O.getComponent(c) - x[q + c]) * .7; x[q + c] += f; this.old[q + c] += f; } }
    }
    if (mace) {
      // One long tail: the first lock swings, the others are bound to it.
      const lead = this.knots[0]; for (let j = 1; lead + j < n; j++) { const b = (lead + j) * 3; for (let i = 1; i < strands.length; i++) if (strands[i].tied && this.knots[i] + j < n) { const q = (i * n + this.knots[i] + j) * 3, a = i * 2.4, r = .034 * scale * sqrt((i + .5) / strands.length); x[q] = x[b] + cos(a) * r; x[q + 1] = x[b + 1]; x[q + 2] = x[b + 2] + sin(a) * r; } }
      return;
    }
    for (let j = 1; j < last; j++) {
      C.set(0, 0, 0); let c = 0; for (let i = 0; i < strands.length; i++) if (strands[i].tied && this.knots[i] + j < n) { const q = (i * n + this.knots[i] + j) * 3; C.x += x[q]; C.y += x[q + 1]; C.z += x[q + 2]; c++; } if (!c) break; C.multiplyScalar(1 / c);
      const pull = .16 / j; for (let i = 0; i < strands.length; i++) if (strands[i].tied && this.knots[i] + j < n) { const q = (i * n + this.knots[i] + j) * 3, a = i * 2.4, r = (.05 + .012 * j) * scale * sqrt((i + .5) / strands.length); x[q] += (C.x + cos(a) * r - x[q]) * pull; x[q + 1] += (C.y - x[q + 1]) * pull * .4; x[q + 2] += (C.z + sin(a) * r - x[q + 2]) * pull; }
    }
  }
  private eased?: Float32Array; private knots?: number[]; private readonly node0 = new T.Vector3();
  private write(m: T.Matrix4) {
    const {bent, turn, nodes: n, count, boneMatrices: out, scale} = this, k = bonesOf(n), x = this.eased ??= new Float32Array(this.x.length); if (!out) return;
    // A blow or a shoulder may break the chain; the lock itself only bends.
    x.set(this.x); for (let pass = 0; pass < 2; pass++) for (let i = 0; i < count; i++) for (let j = 2; j < n - 1; j++) { const q = (i * n + j) * 3; for (let a = q; a < q + 3; a++) x[a] = x[a] * .5 + (x[a - 3] + x[a + 3]) * .25; } m.decompose(O, H, S); S.setScalar(scale);
    for (let i = 0; i < count; i++) for (let b = 0; b < k; b++) {
      const q = (i * k + b) * 3; curveAt(x, i * n, n, b / PARTS, P, C); O.fromArray(turn, q).applyQuaternion(H); Q.setFromUnitVectors(O, C).multiply(H);
      M.compose(P, Q, S); O.fromArray(bent, q); const e = M.elements; for (let c = 0; c < 3; c++) e[12 + c] -= e[c] * O.x + e[4 + c] * O.y + e[8 + c] * O.z; M.toArray(out, (i * k + b) * 16);
    }
  }
}
const P = V(0, 0, 0), D = V(0, 0, 0), E = V(0, 0, 0), C = V(0, 0, 0), O = V(0, 0, 0), S = V(1, 1, 1), H = new T.Quaternion(), Q = new T.Quaternion(), M = new T.Matrix4(), D16 = new T.Matrix4();
/** Two frames between nodes: a lock is a curve, never a broken stick. */
const PARTS = 2, bonesOf = (nodes: number) => max(0, (nodes - 1) * PARTS + 1);
/** Point and direction on the curve through the nodes, `u` in nodes. */
function curveAt(x: ArrayLike<number>, base: number, n: number, u: number, at: T.Vector3, dir: T.Vector3) {
  const j = min(n - 2, floor(u)), t = u - j, a = (base + max(0, j - 1)) * 3, b = (base + j) * 3, c = b + 3, d = (base + min(n - 1, j + 2)) * 3, tt = t * t, ttt = tt * t;
  const wa = -.5 * ttt + tt - .5 * t, wb = 1.5 * ttt - 2.5 * tt + 1, wc = -1.5 * ttt + 2 * tt + .5 * t, wd = .5 * ttt - .5 * tt, da = -1.5 * tt + 2 * t - .5, db = 4.5 * tt - 5 * t, dc = -4.5 * tt + 4 * t + .5, dd = 1.5 * tt - t;
  at.set(x[a] * wa + x[b] * wb + x[c] * wc + x[d] * wd, x[a + 1] * wa + x[b + 1] * wb + x[c + 1] * wc + x[d + 1] * wd, x[a + 2] * wa + x[b + 2] * wb + x[c + 2] * wc + x[d + 2] * wd);
  dir.set(x[a] * da + x[b] * db + x[c] * dc + x[d] * dd, x[a + 1] * da + x[b + 1] * db + x[c + 1] * dc + x[d + 1] * dd, x[a + 2] * da + x[b + 2] * db + x[c + 2] * dc + x[d + 2] * dd).normalize();
}

/** Skins of the locks and of what they wear, bent by the nodes. */
export function lockShapes(o: LockLook, strands: readonly Strand[]): {flesh: T.BufferGeometry; bands: T.BufferGeometry | null} {
  const flesh = new Skin(), bands = new Skin(), base = new T.Color(o.color), streak = new T.Color(o.streak ?? o.color), tips = o.tips ? new T.Color(o.tips) : null, metal = new T.Color(o.ring ?? '#8a7348'), quills = new T.Color(o.quills ?? o.color), c = new T.Color(), grain = o.grain ?? 'smooth', taper = o.taper ?? .45;
  strands.forEach((s, i) => {
    const n = s.points.length, thin = s.r < .008, around = s.quill ? 4 : thin ? 5 : s.r > .019 ? 9 : s.r > .0125 ? 7 : 6, long = s.points[0].distanceTo(s.points[1]) * (n - 1), knots = grain === 'smooth' || s.quill ? 0 : Math.round(long / (s.r * (grain === 'plait' ? 4.2 : 2.2))), along = s.quill ? 5 : knots ? knots * (grain === 'plait' ? 4 : 2) : thin ? 10 : 13;
    const girth = (t: number) => s.r * (.82 + .18 * smooth(t, 0, .08)) * (1 - taper * t ** 1.4) * (t > .93 ? sqrt(max(.004, (1 - t) / .07)) : 1), own = s.quill ? quills : i % 3 === 1 ? streak : base, shade = .86 + .24 * noise(i, 7);
    flesh.tube(s, i, n, along, around, 0, 1, (t, a) => girth(t) * (knots ? grain === 'plait' ? .86 + .24 * abs(sin(PI * (t * knots + (sin(a) > 0 ? .5 : 0)))) : 1 + .15 * abs(sin(PI * t * knots)) ** .6 - .08 : 1),
      (t, a) => { const dip = knots ? .55 + .5 * abs(sin(PI * (t * knots + (grain === 'plait' && sin(a) > 0 ? .5 : 0)))) : .93 + .12 * sin(t * 40 + i * 3); c.copy(own).multiplyScalar(shade * dip * (.72 + .28 * smooth(t, 0, .1))); if (tips && noise(i, 21) < .62) c.lerp(tips, smooth(t, .66 + .1 * noise(i, 9), .86)); return c; });
    if (s.quill || !o.rings) return;
    const kind = o.band ?? 'ring';
    for (let q = 0; q < o.rings; q++) {
      if (noise(i * 7 + q, 11) > (kind === 'wrap' ? .62 : .82)) continue;
      const at = .14 + .72 * (q + .15 + .7 * noise(i + q * 13, 12)) / o.rings, size = (kind === 'sleeve' ? .042 + .03 * noise(i + q, 13) : kind === 'wrap' ? .032 : kind === 'bead' ? .013 : .011 + .006 * noise(q + i, 14)) / long, turns = kind === 'wrap' ? 5 : 1, bright = .78 + .4 * noise(i + q, 15);
      bands.tube(s, i, n, kind === 'wrap' ? turns * 2 : kind === 'bead' ? 5 : kind === 'sleeve' ? 11 : 4, max(6, around), at, min(.96, at + size), (t, _a, k) => girth(t) * (kind === 'wrap' ? 1.05 + .2 * abs(sin(PI * k * turns)) : kind === 'bead' ? 1.02 + .5 * sin(PI * k) : kind === 'sleeve' ? .98 + .2 * smooth(k, 0, .08) * (1 - smooth(k, .92, 1)) + .07 * Number(k > .08 && k < .2 || k > .8 && k < .92) : k < .02 || k > .98 ? .98 : 1.24), (_t, a, k) => c.copy(metal).multiplyScalar(bright * (kind === 'wrap' ? .55 + .5 * abs(sin(PI * k * turns)) : kind === 'sleeve' ? .8 + .25 * abs(sin(k * PI * 3)) : .9 + .15 * sin(a * 3))));
    }
  });
  if (o.tied) {
    // The cord of the knot, then the mace of dried locks at the end of the long tail.
    const s = strands[0], n = s.points.length, k = n === 14 ? 3 / 13 : 4 / (n - 1);
    if (n === 14) { bands.tube(s, 0, n, 30, 14, k - .02, k + .1, (_t, _a, u) => .05 * (.95 + .12 * abs(sin(PI * u * 7))), (_t, _a, u) => c.copy(metal).multiplyScalar(.6 + .5 * abs(sin(PI * u * 7)))); flesh.tube(s, 0, n, 22, 18, .9, 1, (_t, a, u) => max(.002, .088 * sqrt(max(0, 1 - (2 * u - 1) ** 2)) * (1 + .3 * abs(sin(a * 4.5 + u * 9)) ** 3)), (_t, a, u) => c.copy(base).multiplyScalar(.7 + .6 * abs(sin(a * 4.5 + u * 9)))); }
  }
  return {flesh: flesh.done()!, bands: bands.done()};
}
class Skin {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private si: number[] = []; private sw: number[] = []; private ix: number[] = [];
  /** A tube around part of a lock. Radius and colour come from the place along it, the angle, and the place in the part. */
  tube(s: Strand, i: number, nodes: number, along: number, around: number, from: number, to: number, r: (t: number, a: number, k: number) => number, color: (t: number, a: number, k: number) => T.Color) {
    const flat = s.points.flatMap(q => [q.x, q.y, q.z]), bones = bonesOf(nodes), start = this.p.length / 3, side = V(1, 0, 0), b = V(0, 0, 0), at = V(0, 0, 0), dir = V(0, 0, 0), grid: T.Vector3[] = [];
    for (let k = 0; k <= along; k++) {
      const u = k / along, t = from + (to - from) * u; curveAt(flat, 0, nodes, t * (nodes - 1), at, dir); if (!k && abs(dir.x) > .8) side.set(0, 0, 1); side.addScaledVector(dir, -side.dot(dir)).normalize(); b.crossVectors(dir, side);
      const w = clamp(t * (bones - 1), 0, bones - 1), j = min(bones - 2, floor(w)), f = w - j;
      for (let a = 0; a < around; a++) { const g = a / around * PI * 2, q = r(t, g, u), v = at.clone().addScaledVector(side, cos(g) * q).addScaledVector(b, sin(g) * q); grid.push(v); this.p.push(v.x, v.y, v.z); const c = color(t, g, u); this.c.push(c.r, c.g, c.b); this.si.push(i * bones + j, i * bones + j + 1, 0, 0); this.sw.push(1 - f, f, 0, 0); if (k < along) { const x = start + k * around + a, y = start + k * around + (a + 1) % around; this.ix.push(x, y, x + around, y, y + around, x + around); } }
    }
    for (let k = 0; k <= along; k++) for (let a = 0; a < around; a++) { const v = (kk: number, aa: number) => grid[clamp(kk, 0, along) * around + (aa + around) % around]; P.copy(v(k + 1, a)).sub(v(k - 1, a)); C.copy(v(k, a + 1)).sub(v(k, a - 1)); O.crossVectors(C, P).normalize(); if (!O.lengthSq()) O.set(0, -1, 0); this.n.push(O.x, O.y, O.z); }
  }
  done() {
    if (!this.p.length) return null; const g = new T.BufferGeometry(), f = (name: string, l: number[], k: number) => g.setAttribute(name, new T.BufferAttribute(new Float32Array(l), k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('skinWeight', this.sw, 4);
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(this.si), 4)); g.setIndex(this.ix); return g;
  }
}
type Hair={strands:Strand[];calm:Float32Array;shape?:ReturnType<typeof lockShapes>};
const known=new Map<string,Hair>();
export const restLocks=(key:string)=>known.get(key);
export function installLocks(key:string,hair:Hair){
  if(!known.has(key))known.set(key,hair);
}
/** The locks of one hunter, ready to hang from the head. `key` names a body whose locks always hang the same way at rest. */
export function growLocks(key: string, o: LockLook, clay: Pick<Sculpture, 'cast'>, bars: readonly Bar[], root: T.Object3D): Locks | null {
  if (o.from === 'none') return null;
  const seen = known.get(key), strands = seen?.strands ?? strandsOf(o, clay), locks = new Locks(strands, bars, root, seen?.calm, o.tied === 'mace' ? MACE : o.tied === 'high' ? HIGH : NAPE);
  const shape=seen?.shape??lockShapes(o,strands);
  if(!seen)known.set(key,{strands,calm:locks.calm,shape});
  const {flesh, bands} = shape, put = (g: T.BufferGeometry, m: T.Material, name: string) => {
    const mesh = new T.SkinnedMesh(g, m); mesh.name = name; mesh.bind(locks, new T.Matrix4()); mesh.onBeforeRender = (_r, _s, eye) => { const a = eye.matrixWorld.elements, b = root.matrixWorld.elements; locks.far = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]); }; g.boundingSphere = mesh.boundingSphere = new T.Sphere(V(0, -.1, .05), .75 + (o.long ?? .54)); root.add(mesh);
  };
  put(flesh, clad(new T.MeshStandardMaterial({vertexColors: true, roughness: o.grain && o.grain !== 'smooth' ? .66 : .47, metalness: 0}), 'lock', 11, .55), 'locks');
  if (bands) put(bands, clad(new T.MeshStandardMaterial({vertexColors: true, roughness: o.band === 'wrap' ? .8 : .36, metalness: o.band === 'wrap' ? .05 : .7}), o.band === 'wrap' ? 'leather' : 'metal', 16, .5, .8), 'lock-bands');
  return locks;
}
