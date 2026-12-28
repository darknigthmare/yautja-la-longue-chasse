import data from './data/exoPyramid.json' with {type: 'json'};

/** The old pyramid of the trials: its outside is a hill that one climbs by the stair, its inside a plan of rooms whose
 * walls change places. Everything is told in metres from its middle; the country only knows heights over the ground. */
export const pyramid = data;
export type Box = readonly number[];
export type PyramidRoom = (typeof data.rooms)[number];
type Block = {u: number; v: number; w: number; d: number; h: number; c: number; s: number; round: boolean};

const clamp = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;
/** How far inside a box a point is; under 0, how far outside. */
export const inside = ([u0, v0, u1, v1]: Box, u: number, v: number) => {
  const a = Math.min(u - u0, u1 - u), b = Math.min(v - v0, v1 - v);
  return a >= 0 && b >= 0 ? Math.min(a, b) : -Math.hypot(Math.min(a, 0), Math.min(b, 0));
};
/** Height of the outside: one smooth slope, then nine narrow steps. `m`: how far from the middle, along the wider axis. */
export function pyramidFace(m: number) {
  const {half, shoulder, shoulderM, head, highM, steps} = data;
  if (m >= half) return 0;
  if (m > shoulder) return shoulderM * (half - m) / (half - shoulder);
  return m <= head ? highM : shoulderM + (highM - shoulderM) * Math.min(steps, Math.floor((shoulder - m) / (shoulder - head) * steps) + 1) / steps;
}
/** Middle of each slab of the room of the offerings, and the way its head points: outwards. */
export const offeringSlabs = Array.from({length: data.offerings.count}, (_, i) => {
  const a = (i + .5) / data.offerings.count * Math.PI * 2, {at, ring} = data.offerings;
  return {u: at[0] + Math.sin(a) * ring, v: at[1] - Math.cos(a) * ring, turn: a};
});
const block = (u: number, v: number, w: number, d: number, h: number, turn = 0): Block => ({u, v, w: w / 2, d: d / 2, h, c: Math.cos(turn), s: Math.sin(turn), round: false});
const post = (u: number, v: number, r: number, h: number): Block => ({u, v, w: r, d: r, h, c: 1, s: 0, round: true});
/** The leaning buttresses along the walls, clear of the doors and of the slabs. `u`, `v`: on the wall; `dx`, `dz`: along it, the room on its right.
 * `r`: half depth of each of the three set-backs, from the floor up; `lean`: how far the wall leans in at the top. */
export const buttresses = data.rooms.map(w => {
  const [u0, v0, u1, v1] = w.box, big = u1 - u0 > 12 && v1 - v0 > 10, lean = big ? .7 : .22, thin = big ? 1 : .5, out: {u: number; v: number; dx: number; dz: number; side: number; n: number; lean: number; r: readonly number[]; half: number}[] = [];
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  corners.forEach(([a, b], side) => {
    const [c, d] = corners[(side + 1) % 4], long = Math.hypot(c - a, d - b), dx = (c - a) / long, dz = (d - b) / long, n = Math.round(long / 5.4); if (w.id === 'porche' && side === 2) return;
    for (let k = 0; k <= n; k++) {
      const s = k / n * long, u = a + dx * s, v = b + dz * s, near = (q: number, m: number) => { const x = u + dx * q + dz * m, z = v + dz * q - dx * m; return data.rooms.some(r => r !== w && inside(r.box, x, z) > 0) || data.gates.some(g => inside(g.box, u + dx * q - dz * .6, v + dz * q + dx * .6) > 0); };
      if ([-1.2, -.6, 0, .6, 1.2].some(q => near(q, .5))) continue;
      out.push({u, v, dx, dz, side, n: k, lean, r: [.72 * thin, .5 * thin, .34 * thin], half: .85});
    }
  });
  return out;
});
/** What stands in the rooms. */
const furniture: Block[] = [
  ...data.guardians.at.map(([u, v]) => post(u, v, data.guardians.r, data.guardians.h)), block(data.sarcophagus.at[0], data.sarcophagus.at[1], data.sarcophagus.w, data.sarcophagus.d, data.sarcophagus.h),
  ...offeringSlabs.map(s => block(s.u, s.v, data.offerings.wide, data.offerings.long, data.offerings.h, s.turn)), ...data.eggs.map(([u, v, k]) => post(u, v, .42 * k, .95 * k)), post(data.mother.at[0], data.mother.at[1], data.mother.r, data.mother.h),
  ...buttresses.flatMap((list, i) => list.map(({u, v, dx, dz, lean, r: [r], half}): Block => { const high = data.rooms[i].high, front = r * 1.5 + lean * 1.6 / high; return {u: u - dz * front / 2, v: v + dx * front / 2, w: half, d: front / 2, h: high, c: dx, s: dz, round: false}; })),
];
/** Which room this is. The last ones of the list lie over the edges of the others. */
export function pyramidRoom(u: number, v: number): PyramidRoom | null {
  let best: PyramidRoom | null = null, deep = 0;
  for (const r of data.rooms) { const d = inside(r.box, u, v); if (d > deep) { deep = d; best = r; } }
  return best;
}
export class Pyramid {
  /** How far each slab has come down: 0 open, 1 shut. Moved by whoever plays the shift. */
  readonly gates = data.gates.map(() => 0);
  constructor(readonly at: readonly [number, number]) {}
  /** Metres from the floor to the stone overhead. */
  ceiling(x: number, z: number) { const u = x - this.at[0], v = z - this.at[1]; let h = Infinity; for (const r of data.rooms) if (inside(r.box, u, v) >= 0) h = Math.min(h, r.high); return h; }
  /** 0 under the sky, 1 two metres past the door. */
  roof(x: number, z: number) {
    const u = x - this.at[0], v = z - this.at[1], [, , , mouth] = data.rooms[0].box;
    return data.rooms.some(r => inside(r.box, u, v) >= 0) ? data.rooms[0] === pyramidRoom(u, v) ? clamp((mouth - v) / 2) : 1 : 0;
  }
  /** Is this point on the ground of the pyramid, `margin` metres around it included? */
  covers(x: number, z: number, margin = 0) { return Math.max(Math.abs(x - this.at[0]), Math.abs(z - this.at[1])) < data.stair.foot + margin; }
  /** Metres over the ground: walls, stair, slabs and all that stands in the rooms. */
  top(x: number, z: number) {
    const u = x - this.at[0], v = z - this.at[1], m = Math.max(Math.abs(u), Math.abs(v)), {stair, head, highM, wallM, leanM, shoulder} = data;
    if (m >= stair.foot + 3) return 0;
    if (Math.abs(u) < stair.half && v > head) return highM * clamp((stair.foot - v) / (stair.foot - head));
    let deep = -Infinity; for (const r of data.rooms) deep = Math.max(deep, inside(r.box, u, v));
    if (deep >= 0) {
      let h = 0;
      data.gates.forEach((g, i) => { if (this.gates[i] > 0) { const d = inside(g.box, u, v); if (d > 0) h = Math.max(h, g.high * this.gates[i] * clamp(d / leanM)); } });
      for (const f of furniture) {
        const a = u - f.u, b = v - f.v, d = f.round ? f.w - Math.hypot(a, b) : Math.min(f.w - Math.abs(a * f.c + b * f.s), f.d - Math.abs(b * f.c - a * f.s));
        if (d > 0) h = Math.max(h, f.h * clamp(d / Math.min(.3, f.d * .6)));
      }
      return h;
    }
    const cut = inside(data.notch, u, v); if (cut >= 0) return 0;
    let h = Math.max(Math.abs(u) < stair.half + stair.cheek && v > head ? highM * clamp((stair.foot - v) / (stair.foot - head)) + 1 : 0, pyramidFace(m)) * clamp(-cut / leanM);
    // Over the rooms nobody walks: the steps of the top are too high, and the walls below go all the way up.
    if (m > head) h = Math.max(h, wallM * clamp(Math.max(shoulder - m, deep + 3) / leanM) * clamp(-deep / leanM));
    return h;
  }
}
/** The slabs that are open in each of the two states. Before the seal is pressed, all of them. */
export const gateShut = (i: number, state: number | null) => state !== null && data.gates[i].open !== state % 2;
export type PyramidShift = {/** Seconds since the seal was pressed. */ clock: number; state: number};
/** One step of the walls. A slab waits as long as someone stands under it. Returns whether the walls start to move. */
export function stepPyramid(p: Pyramid, shift: PyramidShift | null, seconds: number, who: readonly {x: number; z: number}[]) {
  const before = shift?.state ?? null; if (shift) { shift.clock += seconds; shift.state = Math.floor(shift.clock / data.shift.everyS); }
  data.gates.forEach((g, i) => {
    const shut = gateShut(i, shift?.state ?? null), held = shut && who.some(q => inside(g.box, q.x - p.at[0], q.z - p.at[1]) > -data.shift.clearM);
    if (!held) p.gates[i] = clamp(p.gates[i] + (shut ? 1 : -1) * seconds / data.shift.moveS);
  });
  return !!shift && shift.state !== before;
}
