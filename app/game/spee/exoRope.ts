/** A rope with a body at its end, as weights and lengths: it hangs, swings, turns, drags on the ground and comes to
 * rest by itself. Metres, seconds. No drawing here. */
export type P3 = [number, number, number];
const LINKS = 8, STEP = 1 / 120;
export type RopeAir = {gravity: number; wind: readonly [number, number]; /** Someone walking through: feet and height. */ walker?: P3; floor: (x: number, z: number) => number};
export class HungRope {
  /** Links of the rope, then the hind feet, then the head. */
  readonly nodes: P3[] = []; private readonly old: P3[] = [];
  /** Around its own axis, radians. */
  twist = 0; private spin = 0; private left = 0; private tied = true; long: number;
  constructor(readonly top: P3, feet: P3, head: P3, private readonly rod: number, /** Half thickness of the body. */ private readonly girth: number, readonly rest: number) {
    this.long = Math.hypot(feet[0] - top[0], feet[1] - top[1], feet[2] - top[2]);
    for (let i = 0; i <= LINKS; i++) this.nodes.push([0, 1, 2].map(a => top[a] + (feet[a] - top[a]) * i / LINKS) as P3);
    this.nodes.push([...head]); for (const n of this.nodes) this.old.push([...n]);
  }
  /** Hung long ago: straight down and still. */
  static still(top: P3, rod: number, girth: number, rest: number) { return new HungRope(top, [top[0], top[1] - rest, top[2]], [top[0], top[1] - rest - rod, top[2]], rod, girth, rest); }
  get feet() { return this.nodes[LINKS]; }
  get head() { return this.nodes[LINKS + 1]; }
  /** Metres per second of the heavy end. */
  get speed() { const a = this.head, b = this.old[LINKS + 1]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / STEP; }
  release() { this.tied = false; }
  push(x: number, z: number) { const o = this.old[LINKS + 1]; o[0] -= x * STEP; o[2] -= z * STEP; this.spin += (x - z) * .3; }
  step(dt: number, air: RopeAir) {
    this.left = Math.min(.1, this.left + dt); while (this.left >= STEP) { this.left -= STEP; this.tick(air); }
  }
  private tick({gravity, wind, walker, floor}: RopeAir) {
    const {nodes, old} = this, last = LINKS + 1, link = this.long / LINKS;
    for (let i = this.tied ? 1 : 0; i <= last; i++) {
      const n = nodes[i], o = old[i], heavy = i >= LINKS, keep = heavy ? .9988 : .992, gust = heavy ? .012 : .05;
      for (let a = 0; a < 3; a++) { const v = (n[a] - o[a]) * keep; o[a] = n[a]; n[a] += v; }
      n[1] -= gravity * STEP * STEP; n[0] += wind[0] * gust * STEP * STEP; n[2] += wind[1] * gust * STEP * STEP;
    }
    // The body outweighs the rope: it moves the links far more than they move it.
    const weight = (i: number) => i === 0 && this.tied ? 0 : i < LINKS ? 1 : i === LINKS ? .06 : .045;
    for (let k = 0; k < 26; k++) {
      for (let i = 0; i < last; i++) {
        const a = nodes[i], b = nodes[i + 1], want = i === LINKS ? this.rod : link, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-6;
        // A rope pulls, it never pushes.
        if (i < LINKS && d <= want) continue;
        const wa = weight(i), wb = weight(i + 1), s = (d - want) / d / (wa + wb);
        a[0] += dx * s * wa; a[1] += dy * s * wa; a[2] += dz * s * wa; b[0] -= dx * s * wb; b[1] -= dy * s * wb; b[2] -= dz * s * wb;
      }
      if (this.tied) for (let a = 0; a < 3; a++) nodes[0][a] = this.top[a];
      for (let i = 1; i <= last; i++) { const n = nodes[i], y = floor(n[0], n[2]) + (i >= LINKS ? this.girth : .02); if (n[1] < y) { n[1] = y; const o = old[i]; o[0] += (n[0] - o[0]) * .2; o[2] += (n[2] - o[2]) * .2; o[1] = y; } }
    }
    if (walker) {
      // Whoever walks into it moves it aside.
      const a = this.feet, b = this.head, mid = Math.max(0, Math.min(1, (walker[1] + 1.1 - a[1]) / ((b[1] - a[1]) || 1e-6))), x = a[0] + (b[0] - a[0]) * mid - walker[0], z = a[2] + (b[2] - a[2]) * mid - walker[2], d = Math.hypot(x, z) || 1e-6, near = this.girth + .34 - d;
      if (near > 0 && Math.min(a[1], b[1]) < walker[1] + 1.9) for (const [n, o] of [[a, old[LINKS]], [b, old[last]]]) { const px = x / d * near * .2, pz = z / d * near * .2; n[0] += px; n[2] += pz; o[0] += px * .97; o[2] += pz * .97; this.spin += near * .02 * (x > 0 ? 1 : -1); }
    }
    this.spin += (-this.twist * .9 - this.spin * .22 + .06 * (wind[0] - wind[1]) * .1) * STEP; this.twist += this.spin * STEP;
  }
}
