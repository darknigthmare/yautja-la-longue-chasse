/** The carved wall of the clan rooms, drawn once as a height field and repeated around them.
 * Coordinates are those of one panel: u to the right, v downwards, both 0 to 1. */
export const RELIEF = {w: 384, h: 448};
type P = readonly [number, number];
const {w: W, h: H} = RELIEF, ASPECT = H / W;

/** Heights 0 (deep) to 1 (proud), bevelled where shapes overlap. */
export function carvedPanel(): Float32Array {
  const out = new Float32Array(W * H).fill(.06);
  // Everything is a distance to an edge, in panel widths: a bevel, then a flat top.
  const stamp = (box: readonly [number, number, number, number], top: number, bevel: number, d: (x: number, y: number) => number, cut = false) => {
    const [x0, y0, x1, y1] = box;
    for (let j = Math.max(0, Math.floor(y0 * H)); j < Math.min(H, Math.ceil(y1 * H)); j++) for (let i = Math.max(0, Math.floor(x0 * W)); i < Math.min(W, Math.ceil(x1 * W)); i++) {
      const inside = d((i + .5) / W, (j + .5) / H * ASPECT);
      if (inside <= 0) continue;
      const k = Math.min(1, inside / bevel), n = j * W + i;
      out[n] = cut ? out[n] * (1 - k) + top * k : Math.max(out[n], top * (.35 + .65 * k));
    }
  };
  const around = (pts: readonly P[], r: number) => [Math.min(...pts.map(p => p[0])) - r, Math.min(...pts.map(p => p[1])) - r / ASPECT,
    Math.max(...pts.map(p => p[0])) + r, Math.max(...pts.map(p => p[1])) + r / ASPECT] as const;
  const seg = (x: number, y: number, a: P, b: P) => {
    const ax = a[0], ay = a[1] * ASPECT, dx = b[0] - ax, dy = b[1] * ASPECT - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t);
  };
  const bar = (a: P, b: P, r: number, top: number, bevel = r * .7) => stamp(around([a, b], r), top, bevel, (x, y) => r - seg(x, y, a, b));
  const slab = (pts: readonly P[], top: number, bevel = .018, cut = false) => {
    const q = pts.map(([x, y]) => [x, y * ASPECT] as const);
    stamp(around(pts, 0), top, bevel, (x, y) => {
      let d = 9;
      for (let i = 0; i < q.length; i++) {
        const [ax, ay] = q[i], [bx, by] = q[(i + 1) % q.length], l = Math.hypot(bx - ax, by - ay);
        d = Math.min(d, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l);
      }
      return d;
    }, cut);
  };
  const rect = (x: number, y: number, w: number, h: number, top: number, lean = 0, bevel?: number, cut?: boolean) =>
    slab([[x, y], [x + w, y + lean], [x + w, y + h + lean], [x, y + h]], top, bevel, cut);
  const curve = (pts: readonly P[], r: number, top: number) => {
    for (let i = 1; i < pts.length; i++) bar(pts[i - 1], pts[i], r, top);
  };
  const bend = (a: P, b: P, c: P, r: number, top: number, n = 9) =>
    curve(Array.from({length: n + 1}, (_, i) => { const t = i / n, s = 1 - t; return [s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]] as const; }), r, top);
  const arch = (x: number, y: number, r: number, thick: number, top: number, legs: number) => {
    stamp([x - r - thick, y - (r + thick) / ASPECT, x + r + thick, y + legs], top, thick * .45, (u, v) => {
      const dx = u - x, dy = v - y * ASPECT;
      const d = dy < 0 ? Math.hypot(dx, dy) : Math.abs(dx);
      return dy > legs * ASPECT ? 0 : thick / 2 - Math.abs(d - r);
    });
  };
  const cog = (x: number, y: number, r: number, teeth: number, top: number) => {
    stamp([x - r * 1.3, y - r * 1.3 / ASPECT, x + r * 1.3, y + r * 1.3 / ASPECT], .02, .02, (u, v) => {
      const dx = u - x, dy = v - y * ASPECT, a = Math.atan2(dy, dx);
      return r * (.78 + .22 * Math.sign(Math.sin(a * teeth))) - Math.hypot(dx, dy);
    }, true);
    stamp([x - r, y - r / ASPECT, x + r, y + r / ASPECT], top, .012, (u, v) => r * .34 - Math.hypot(u - x, v - y * ASPECT));
  };

  // Ground plates, so that nothing is ever bare.
  rect(.02, .02, .3, .3, .2); rect(.34, .02, .3, .26, .24); rect(.66, .03, .32, .3, .2);
  rect(.03, .34, .26, .3, .22); rect(.3, .3, .34, .42, .3); rect(.68, .36, .3, .36, .18);
  rect(.03, .66, .28, .32, .24); rect(.33, .74, .3, .24, .2); rect(.66, .74, .32, .24, .26);
  // Knotted cords above, on the left.
  for (let i = 0; i < 9; i++) bend([.04 + i * .035, .02], [.18 + .06 * Math.sin(i * 2.1), .1], [.1 + i * .034, .19 + .02 * Math.sin(i * 1.7)], .011, .62);
  for (let i = 0; i < 4; i++) bend([.03, .05 + i * .04], [.17, .02 + i * .055], [.33, .06 + i * .037], .01, .56);
  // Two slabs above, on the right, then the short pegs under them.
  rect(.72, .07, .27, .055, .74, .02); rect(.71, .15, .28, .05, .8, .015);
  for (let i = 0; i < 6; i++) bar([.69 + i * .05, .235 + .006 * i], [.705 + i * .05, .3 + .006 * i], .014, .6);
  // The leaning stack of slats.
  for (let i = 0; i < 6; i++) rect(.1 - i * .012, .215 + i * .031, .235, .021, .82 - .02 * i, .022, .009);
  // Socketed block over the bright shield, and the shield itself.
  rect(.4, .185, .3, .11, .66, 0, .02); cog(.47, .235, .052, 9, .6); rect(.55, .2, .12, .03, .86); rect(.56, .245, .11, .028, .82);
  slab([[.37, .315], [.63, .3], [.585, .425], [.41, .43]], 1, .02);
  // The eight-sided niche: three nested arches around a toothed eye.
  slab([[.315, .47], [.39, .425], [.575, .425], [.635, .49], [.635, .7], [.33, .71]], .56, .016);
  arch(.475, .55, .112, .03, .84, .075); arch(.475, .55, .078, .024, .72, .075); arch(.475, .55, .047, .02, .62, .07);
  cog(.475, .57, .042, 8, .5);
  // Its bracket, three fingers to the right.
  bar([.3, .62], [.3, .715], .02, .9); bar([.3, .625], [.52, .632], .016, .92); bar([.33, .672], [.5, .676], .014, .8); bar([.3, .715], [.53, .722], .018, .94);
  // The great leaning spine and the ribs that cross it.
  bend([1.02, .3], [.76, .58], [.49, .87], .021, .95, 14); bend([.94, .3], [.7, .55], [.5, .8], .012, .7, 12);
  for (let i = 0; i < 6; i++) {
    const t = i / 5, x = .93 - t * .37, y = .4 + t * .4;
    bend([x - .1, y - .065], [x + .015, y - .035], [x + .075, y + .085], .014, .74);
  }
  bend([.66, .48], [.6, .68], [.66, .92], .013, .7); bend([.9, .42], [1.02, .6], [.86, .84], .014, .66); bend([.78, .56], [.93, .66], [.8, .88], .012, .6);
  // A comb of pegs beside the spine.
  for (let i = 0; i < 8; i++) bar([.83, .62 + i * .017], [.97, .605 + i * .019], .006, .66);
  cog(.735, .385, .062, 11, .44);
  for (let i = 0; i < 5; i++) bar([.665 + i * .022, .42], [.66 + i * .022, .47], .007, .8);
  // The twisted column on the left edge, ringed like a windpipe.
  for (let i = 0; i < 16; i++) bend([.015, .3 + i * .024], [.05, .285 + i * .024], [.085, .305 + i * .024], .011, .64 - .014 * (i % 3), 5);
  bend([.13, .36], [.1, .5], [.145, .62], .022, .72); bend([.2, .37], [.26, .5], [.19, .62], .024, .78);
  stamp([.16, .44, .29, .62], .7, .03, (x, y) => .05 - Math.hypot((x - .22) * .8, (y - .53 * ASPECT) * .55)); cog(.225, .54, .03, 6, .5);
  // The small arch and its vertebrae.
  arch(.155, .7, .085, .024, .82, .09); arch(.155, .705, .05, .018, .66, .08);
  for (let i = 0; i < 9; i++) slab([[.11 - .003 * i, .7 + i * .026], [.2 + .003 * i, .7 + i * .026], [.185, .718 + i * .026], [.125, .718 + i * .026]], .9 - .035 * (i % 2), .008);
  for (const s of [0, 1]) bend([s ? .24 : .07, .8], [s ? .3 : .01, .88], [s ? .22 : .09, .97], .018, .7);
  // Folded leaves at the foot.
  slab([[.26, .86], [.33, .76], [.4, .9], [.33, .985]], .78); slab([[.36, .8], [.42, .75], [.5, .92], [.43, .98]], .66); bend([.3, .98], [.36, .84], [.46, .78], .01, .9);
  // Plain slabs, the ladder and the half wheel, at the right foot.
  for (let i = 0; i < 4; i++) rect(.8, .8 + i * .036, .19, .026, .86 - .05 * i, .006, .01);
  rect(.67, .895, .1, .09, .5); for (let i = 0; i < 5; i++) bar([.68, .91 + i * .016], [.76, .91 + i * .016], .006, .84);
  arch(.88, .99, .05, .018, .84, .01); arch(.88, .99, .028, .014, .7, .01);
  return weathered(out);
}
/** Small carving in every bare spot, then the drift of a hand that never used a ruler. */
function weathered(h: Float32Array) {
  const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const cell = (x: number, y: number) => hash((x & 63) + (y & 255) * 71);
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
  };
  for (let n = 0; n < 420; n++) {
    const x = hash(n * 3) * W, y = hash(n * 3 + 1) * H, turn = (hash(Math.floor(n / 6)) * 4 | 0) * .7 - .8, long = 7 + 20 * hash(n * 3 + 2), wide = 1.6 + 3.4 * hash(n + 900), top = .3 + .26 * hash(n + 70);
    const c = Math.cos(turn), s = Math.sin(turn), r = Math.ceil(long + wide);
    for (let j = Math.max(0, Math.floor(y) - r); j < Math.min(H, y + r); j++) for (let i = Math.max(0, Math.floor(x) - r); i < Math.min(W, x + r); i++) {
      const u = (i - x) * c + (j - y) * s, v = (j - y) * c - (i - x) * s, d = wide - Math.hypot(Math.max(0, Math.abs(u) - long), v), k = j * W + i;
      if (d > 0 && h[k] < .4) h[k] = Math.max(h[k], top * Math.min(1, .3 + d / wide));
    }
  }
  const out = new Float32Array(h.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = noise(i / 24, j / 24) - .5, b = noise(i / 24 + 31, j / 24 + 57) - .5;
    const x = Math.min(W - 1, Math.max(0, Math.round(i + a * 8))), y = Math.min(H - 1, Math.max(0, Math.round(j + b * 8))), low = h[y * W + x];
    const fold = Math.abs(noise(i / 9 + 3 * a, j / 15) - .5) * 2, pit = noise(i / 3.1, j / 3.1);
    out[j * W + i] = Math.min(1, Math.max(0, low * (.9 + .16 * noise(i / 40, j / 40)) + (1 - low) * .2 * fold + .035 * (pit - .5)));
  }
  return out;
}
/** Tangent-space normals of that wall, ready for a texture. Heights go to alpha. */
export function carvedNormals(height: Float32Array, strength = 5) {
  const out = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const at = (x: number, y: number) => height[Math.min(H - 1, Math.max(0, y)) * W + (x + W) % W];
    const dx = (at(i - 1, j) - at(i + 1, j)) * strength, dy = (at(i, j + 1) - at(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), n = (j * W + i) * 4;
    out[n] = 127.5 + 127.5 * dx / l; out[n + 1] = 127.5 + 127.5 * dy / l; out[n + 2] = 127.5 + 127.5 / l; out[n + 3] = 255 * at(i, j);
  }
  return out;
}
